import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import dotenv from 'dotenv';
import {
  db,
  hashPassword,
  verifyPassword,
  normalizeName,
  type StoredUser,
} from './server/db.ts';
import {
  authenticateToken,
  requireAdmin,
  canAccessUserData,
  createSessionToken,
  destroySession,
  toPublicProfile,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { runEditorialAI, generateMenteeSummaryAI } from './server/ai.ts';

dotenv.config();

const app = express();
const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

// Ensure uploads directory exists
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.doc', '.docx', '.txt', '.zip'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Tipo de arquivo não permitido. Envie imagens, PDFs ou documentos.'));
    }
  },
});

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads route
app.use('/uploads', express.static(UPLOADS_DIR));

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { fullName, password } = req.body;

  if (!fullName || typeof fullName !== 'string' || !password || typeof password !== 'string') {
    res.status(400).json({ error: 'Informe seu nome completo e sua senha.' });
    return;
  }

  const normalized = normalizeName(fullName);
  const users = db.get('users');
  const user = users.find((u) => u.normalizedName === normalized);

  if (!user) {
    res.status(401).json({ error: 'Credenciais inválidas. Verifique seu nome e senha.' });
    return;
  }

  const valid = verifyPassword(password, user.passwordHash, user.salt);
  if (!valid) {
    res.status(401).json({ error: 'Credenciais inválidas. Verifique seu nome e senha.' });
    return;
  }

  // Check account status
  if (user.status === 'pending') {
    res.status(403).json({
      error: 'Cadastro realizado! Sua conta está aguardando a aprovação da equipe do Plano Diretor. Assim que seu acesso for liberado, você poderá entrar no portal.',
      status: 'pending',
    });
    return;
  }

  if (user.status === 'suspended') {
    res.status(403).json({
      error: 'Sua conta está suspensa temporariamente. Entre em contato com a equipe do Plano Diretor.',
      status: 'suspended',
    });
    return;
  }

  // Success: issue secure session token
  const token = createSessionToken(user.id);
  res.json({
    token,
    user: toPublicProfile(user),
  });
});

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  const { fullName, password, confirmPassword, inviteCode, recoveryEmail, specialty } = req.body;

  if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 3) {
    res.status(400).json({ error: 'Informe seu nome completo (mínimo de 3 caracteres).' });
    return;
  }

  // Mandatory recovery email validation on server
  if (!recoveryEmail || typeof recoveryEmail !== 'string' || !recoveryEmail.trim()) {
    res.status(400).json({ error: 'O e-mail de recuperação é obrigatório.' });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const cleanRecoveryEmail = recoveryEmail.trim().toLowerCase();
  if (!emailRegex.test(cleanRecoveryEmail)) {
    res.status(400).json({ error: 'Informe um endereço de e-mail de recuperação válido (ex.: usuario@dominio.com).' });
    return;
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'A senha deve conter no mínimo 6 caracteres.' });
    return;
  }

  if (password !== confirmPassword) {
    res.status(400).json({ error: 'A confirmação de senha não confere.' });
    return;
  }

  const normalized = normalizeName(fullName);
  const users = db.get('users');
  const exists = users.find((u) => u.normalizedName === normalized);

  if (exists) {
    res.status(400).json({
      error: 'Já existe um cadastro com este nome. Caso seja você, utilize a recuperação de senha ou entre em contato com a equipe.',
    });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const now = new Date().toISOString();
  const newUser: StoredUser = {
    id: `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    fullName: fullName.trim(),
    normalizedName: normalized,
    role: 'mentee', // Public registration is ALWAYS mentee role
    status: 'pending', // Public registration is ALWAYS pending approval
    recoveryEmail: cleanRecoveryEmail,
    inviteCode: inviteCode ? String(inviteCode).trim() : undefined,
    specialty: specialty || 'Escritor(a)',
    passwordHash: hash,
    salt,
    createdAt: now,
  };

  db.update('users', (prev) => [...prev, newUser]);

  res.status(201).json({
    message: 'Cadastro realizado! Sua conta está aguardando a aprovação da equipe do Plano Diretor. Assim que seu acesso for liberado, você poderá entrar no portal.',
    user: toPublicProfile(newUser),
  });
});

// GET /api/auth/me
app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res) => {
  res.json({ user: toPublicProfile(req.user!) });
});

// POST /api/auth/logout
app.post('/api/auth/logout', authenticateToken, (req: AuthenticatedRequest, res) => {
  if (req.token) {
    destroySession(req.token);
  }
  res.json({ message: 'Sessão encerrada com sucesso.' });
});

// POST /api/auth/forgot-password
app.post('/api/auth/forgot-password', (req, res) => {
  const { fullName, recoveryEmail } = req.body;

  if (!fullName || typeof fullName !== 'string') {
    res.status(400).json({ error: 'Informe seu nome completo de cadastro.' });
    return;
  }

  if (!recoveryEmail || typeof recoveryEmail !== 'string' || !recoveryEmail.trim()) {
    res.status(400).json({ error: 'Informe o e-mail de recuperação cadastrado.' });
    return;
  }

  const normalized = normalizeName(fullName);
  const normalizedEmail = recoveryEmail.trim().toLowerCase();
  const users = db.get('users');
  const user = users.find((u) => u.normalizedName === normalized);

  if (!user || !user.recoveryEmail) {
    // Return generic message for privacy protection
    res.json({
      message: 'Se o nome informado constar no sistema e possuir e-mail de recuperação correspondente, as instruções de redefinição serão disponibilizadas.',
    });
    return;
  }

  if (user.recoveryEmail.trim().toLowerCase() !== normalizedEmail) {
    res.json({
      message: 'Se o nome informado constar no sistema e possuir e-mail de recuperação correspondente, as instruções de redefinição serão disponibilizadas.',
    });
    return;
  }

  // Create recovery token
  const token = crypto.randomBytes(16).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

  db.update('recoveryTokens', (tokens) => [
    ...tokens.filter((t) => t.userId !== user.id),
    { token, userId: user.id, expiresAt },
  ]);

  res.json({
    message: `Código de verificação gerado para o e-mail cadastrado (${user.recoveryEmail.replace(/(.{2})(.*)(@.*)/, '$1***$3')}).`,
    recoveryToken: token, // Provided for direct in-portal verification flow
  });
});

// POST /api/auth/reset-password
app.post('/api/auth/reset-password', (req, res) => {
  const { token, newPassword, confirmNewPassword } = req.body;

  if (!token || !newPassword) {
    res.status(400).json({ error: 'Token de recuperação e nova senha são obrigatórios.' });
    return;
  }

  if (newPassword.length < 6) {
    res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres.' });
    return;
  }

  if (newPassword !== confirmNewPassword) {
    res.status(400).json({ error: 'A confirmação de senha não confere.' });
    return;
  }

  const tokens = db.get('recoveryTokens');
  const record = tokens.find((t) => t.token === token && new Date(t.expiresAt).getTime() > Date.now());

  if (!record) {
    res.status(400).json({ error: 'Token de recuperação expirado ou inválido.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  db.update('users', (users) =>
    users.map((u) => (u.id === record.userId ? { ...u, passwordHash: hash, salt } : u))
  );

  // Invalidate token
  db.update('recoveryTokens', (tokens) => tokens.filter((t) => t.token !== token));

  res.json({ message: 'Senha atualizada com sucesso! Você já pode entrar com sua nova senha.' });
});

// ==========================================
// ADMIN USER MANAGEMENT
// ==========================================

// GET /api/admin/users
app.get('/api/admin/users', authenticateToken, requireAdmin, (_req, res) => {
  const users = db.get('users');
  res.json(users.map(toPublicProfile));
});

// POST /api/admin/users/:id/approve
app.post('/api/admin/users/:id/approve', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const now = new Date().toISOString();

  let targetUser: StoredUser | undefined;
  db.update('users', (users) =>
    users.map((u) => {
      if (u.id === id) {
        targetUser = { ...u, status: 'approved', approvedAt: now };
        return targetUser;
      }
      return u;
    })
  );

  if (!targetUser) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  res.json({ message: `Conta de ${targetUser.fullName} aprovada com sucesso!`, user: toPublicProfile(targetUser) });
});

// POST /api/admin/users/:id/suspend
app.post('/api/admin/users/:id/suspend', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  if (req.user?.id === id) {
    res.status(400).json({ error: 'Você não pode suspender sua própria conta.' });
    return;
  }

  let targetUser: StoredUser | undefined;
  db.update('users', (users) =>
    users.map((u) => {
      if (u.id === id) {
        targetUser = { ...u, status: 'suspended' };
        return targetUser;
      }
      return u;
    })
  );

  if (!targetUser) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  // Terminate any active sessions for this user
  db.update('sessions', (sessions) => sessions.filter((s) => s.userId !== id));

  res.json({ message: `Acesso de ${targetUser.fullName} suspenso.`, user: toPublicProfile(targetUser) });
});

// POST /api/admin/users/:id/reactivate
app.post('/api/admin/users/:id/reactivate', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  let targetUser: StoredUser | undefined;

  db.update('users', (users) =>
    users.map((u) => {
      if (u.id === id) {
        targetUser = { ...u, status: 'approved' };
        return targetUser;
      }
      return u;
    })
  );

  if (!targetUser) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  res.json({ message: `Conta de ${targetUser.fullName} reativada.`, user: toPublicProfile(targetUser) });
});

// POST /api/admin/users/:id/reset-password
app.post('/api/admin/users/:id/reset-password', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  let updated = false;

  db.update('users', (users) =>
    users.map((u) => {
      if (u.id === id) {
        updated = true;
        return { ...u, passwordHash: hash, salt };
      }
      return u;
    })
  );

  if (!updated) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  // End all active sessions
  db.update('sessions', (sessions) => sessions.filter((s) => s.userId !== id));

  res.json({ message: 'Senha redefinida com sucesso pela equipe administrativa.' });
});

// GET /api/admin/mentee-360/:id
app.get('/api/admin/mentee-360/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const user = db.get('users').find((u) => u.id === id);
  if (!user) {
    res.status(404).json({ error: 'Mentorado não encontrado.' });
    return;
  }

  const devolutivas = db.get('devolutivas').filter((d) => d.userId === id);
  const checkpoints = db.get('checkpointSubmissions').filter((c) => c.userId === id);
  const editorialCalendars = db.get('editorialCalendars').filter((c) => c.userId === id);
  const ideas = db.get('ideas').filter((i) => i.userId === id);
  const books = db.get('books').filter((b) => b.userId === id);
  const projects = db.get('projects').filter((p) => p.userId === id);
  const tasks = db.get('tasks').filter((t) => t.userId === id);
  const goals = db.get('goals').filter((g) => g.userId === id);
  const appointments = db.get('appointments').filter((a) => a.userId === id);
  const brandManual = db.get('brandManuals').find((m) => m.userId === id);
  const financial = db.get('financialRecords').find((f) => f.userId === id);
  const aiSummary = db.get('aiSummaries').filter((s) => s.userId === id).sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))[0];

  res.json({
    user: toPublicProfile(user),
    devolutivas,
    checkpoints,
    editorialCalendars,
    ideas,
    books,
    projects,
    tasks,
    goals,
    appointments,
    brandManual,
    financial,
    aiSummary,
  });
});

// ==========================================
// FILE UPLOADS
// ==========================================
app.post('/api/upload', authenticateToken, upload.single('file'), (req: AuthenticatedRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    return;
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({
    url: fileUrl,
    filename: req.file.originalname,
    size: req.file.size,
  });
});

// ==========================================
// NOTICES (AVISOS)
// ==========================================
app.get('/api/notices', authenticateToken, (req: AuthenticatedRequest, res) => {
  const notices = db.get('notices');
  const user = req.user!;

  if (user.role === 'admin') {
    res.json(notices);
    return;
  }

  // Mentee sees only published notices addressed to 'all' or specifically to them
  const authorized = notices.filter(
    (n) => n.published && (n.targetUserIds === 'all' || (Array.isArray(n.targetUserIds) && n.targetUserIds.includes(user.id)))
  );
  res.json(authorized);
});

app.post('/api/notices', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
  const { title, message, priority, targetUserIds, attachments, published } = req.body;
  if (!title || !message) {
    res.status(400).json({ error: 'Título e mensagem são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newNotice = {
    id: `ntc_${Date.now()}`,
    title: title.trim(),
    message: message.trim(),
    priority: priority || 'Média',
    targetUserIds: targetUserIds || 'all',
    attachments: attachments || [],
    published: published !== undefined ? published : true,
    createdAt: now,
    authorName: req.user!.fullName,
  };

  db.update('notices', (prev) => [newNotice, ...prev]);
  res.status(201).json(newNotice);
});

app.put('/api/notices/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  let updated = false;
  db.update('notices', (prev) =>
    prev.map((n) => {
      if (n.id === id) {
        updated = true;
        return { ...n, ...updates };
      }
      return n;
    })
  );

  if (!updated) {
    res.status(404).json({ error: 'Aviso não encontrado.' });
    return;
  }
  res.json({ message: 'Aviso atualizado com sucesso.' });
});

app.delete('/api/notices/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('notices', (prev) => prev.filter((n) => n.id !== id));
  res.json({ message: 'Aviso excluído.' });
});

// ==========================================
// EVENTS / CALENDAR
// ==========================================
app.get('/api/events', authenticateToken, (req: AuthenticatedRequest, res) => {
  const events = db.get('events');
  const user = req.user!;

  if (user.role === 'admin') {
    res.json(events);
    return;
  }

  const authorized = events.filter(
    (e) => e.targetUserIds === 'all' || (Array.isArray(e.targetUserIds) && e.targetUserIds.includes(user.id))
  );
  res.json(authorized);
});

app.post('/api/events', authenticateToken, requireAdmin, (req, res) => {
  const { title, description, date, startTime, endTime, host, meetUrl, courseId, targetUserIds, status } = req.body;
  if (!title || !date) {
    res.status(400).json({ error: 'Título e data são obrigatórios.' });
    return;
  }

  const newEvent = {
    id: `evt_${Date.now()}`,
    title: title.trim(),
    description: description || '',
    date,
    startTime: startTime || '19:30',
    endTime: endTime || '21:00',
    host: host || 'Equipe GC',
    meetUrl: meetUrl || '',
    courseId: courseId || '',
    targetUserIds: targetUserIds || 'all',
    status: status || 'Confirmado',
    createdAt: new Date().toISOString(),
  };

  db.update('events', (prev) => [...prev, newEvent]);
  res.status(201).json(newEvent);
});

app.put('/api/events/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('events', (prev) => prev.map((e) => (e.id === id ? { ...e, ...req.body } : e)));
  res.json({ message: 'Evento atualizado.' });
});

app.delete('/api/events/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('events', (prev) => prev.filter((e) => e.id !== id));
  res.json({ message: 'Evento excluído.' });
});

// ==========================================
// COURSES & LESSONS (AULAS EM GRUPO)
// ==========================================
app.get('/api/courses', authenticateToken, (req: AuthenticatedRequest, res) => {
  const courses = db.get('courses');
  const user = req.user!;

  if (user.role === 'admin') {
    res.json(courses.sort((a, b) => a.order - b.order));
    return;
  }

  res.json(courses.filter((c) => c.published && !c.isArchived).sort((a, b) => a.order - b.order));
});

app.post('/api/courses', authenticateToken, requireAdmin, (req, res) => {
  const { title, description, icon, order } = req.body;
  if (!title) {
    res.status(400).json({ error: 'Título da matéria é obrigatório.' });
    return;
  }

  const courses = db.get('courses');
  const newCourse = {
    id: `crs_${Date.now()}`,
    title: title.trim(),
    description: description || '',
    icon: icon || 'BookOpen',
    order: order || courses.length + 1,
    published: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
  };

  db.update('courses', (prev) => [...prev, newCourse]);
  res.status(201).json(newCourse);
});

app.put('/api/courses/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('courses', (prev) => prev.map((c) => (c.id === id ? { ...c, ...req.body } : c)));
  res.json({ message: 'Matéria atualizada.' });
});

app.delete('/api/courses/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('courses', (prev) => prev.filter((c) => c.id !== id));
  db.update('courseContents', (prev) => prev.filter((cnt) => cnt.courseId !== id));
  res.json({ message: 'Matéria excluída com sucesso.' });
});

// Course contents
app.get('/api/courses/:courseId/contents', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { courseId } = req.params;
  const user = req.user!;
  const contents = db.get('courseContents').filter((c) => c.courseId === courseId);

  if (user.role === 'admin') {
    res.json(contents.sort((a, b) => a.order - b.order));
    return;
  }

  const authorized = contents.filter(
    (c) => c.published && (c.targetUserIds === 'all' || (Array.isArray(c.targetUserIds) && c.targetUserIds.includes(user.id)))
  );
  res.json(authorized.sort((a, b) => a.order - b.order));
});

app.post('/api/courses/:courseId/contents', authenticateToken, requireAdmin, (req, res) => {
  const {
    title,
    description,
    contentType,
    contentUrl,
    textContent,
    videoUrl,
    attachments,
    activityPrompt,
    activityDeadline,
    externalLinks,
    liveInstructions,
    targetUserIds,
    published,
  } = req.body;
  const { courseId } = req.params;

  if (!title) {
    res.status(400).json({ error: 'Título do conteúdo é obrigatório.' });
    return;
  }

  const allInCourse = db.get('courseContents').filter((c) => c.courseId === courseId);
  const newContent = {
    id: `cnt_${Date.now()}`,
    courseId,
    title: title.trim(),
    description: description || '',
    contentType: contentType || 'Aula Completa',
    contentUrl: contentUrl || '',
    textContent: textContent || '',
    videoUrl: videoUrl || '',
    attachments: Array.isArray(attachments) ? attachments : [],
    activityPrompt: activityPrompt || '',
    activityDeadline: activityDeadline || '',
    externalLinks: Array.isArray(externalLinks) ? externalLinks : [],
    liveInstructions: liveInstructions || '',
    targetUserIds: targetUserIds || 'all',
    published: published !== undefined ? published : true,
    order: allInCourse.length + 1,
    createdAt: new Date().toISOString(),
  };

  db.update('courseContents', (prev) => [...prev, newContent]);
  res.status(201).json(newContent);
});

app.put('/api/course-contents/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('courseContents', (prev) => prev.map((c) => (c.id === id ? { ...c, ...req.body } : c)));
  res.json({ message: 'Conteúdo atualizado.' });
});

app.delete('/api/course-contents/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('courseContents', (prev) => prev.filter((c) => c.id !== id));
  res.json({ message: 'Conteúdo excluído.' });
});

// ==========================================
// MARKETING & EDITORIAL
// ==========================================

// Brand Manuals
app.get('/api/brand-manuals', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const targetId = (userId ? String(userId) : req.user!.id);

  if (!canAccessUserData(req, targetId)) {
    res.status(403).json({ error: 'Acesso não autorizado ao manual de marca solicitado.' });
    return;
  }

  const manual = db.get('brandManuals').find((m) => m.userId === targetId);
  res.json(manual || null);
});

app.post('/api/brand-manuals', authenticateToken, requireAdmin, (req, res) => {
  const { userId, title, description, fileUrl, fileType, externalUrl } = req.body;
  if (!userId || !title) {
    res.status(400).json({ error: 'Mentorado e título do manual são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  let manual = db.get('brandManuals').find((m) => m.userId === userId);

  if (manual) {
    db.update('brandManuals', (prev) =>
      prev.map((m) => (m.userId === userId ? { ...m, title, description, fileUrl, fileType, externalUrl, updatedAt: now } : m))
    );
  } else {
    manual = {
      id: `man_${Date.now()}`,
      userId,
      title,
      description: description || '',
      fileUrl: fileUrl || '',
      fileType: fileType || '',
      externalUrl: externalUrl || '',
      createdAt: now,
      updatedAt: now,
    };
    db.update('brandManuals', (prev) => [...prev, manual!]);
  }

  res.json({ message: 'Manual de marca salvo com sucesso.', manual });
});

// Editorial Proposals (Created by Team)
app.get('/api/editorial-proposals', authenticateToken, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const proposals = db.get('editorialProposals');

  if (user.role === 'admin') {
    res.json(proposals);
    return;
  }

  const authorized = proposals.filter(
    (p) => p.targetUserIds === 'all' || (Array.isArray(p.targetUserIds) && p.targetUserIds.includes(user.id))
  );
  res.json(authorized);
});

app.post('/api/editorial-proposals', authenticateToken, requireAdmin, (req, res) => {
  const {
    bigIdea,
    title,
    suggestedDate,
    theme,
    format,
    funnelStage,
    strategicGoal,
    guidelines,
    externalRefUrl,
    referenceId,
    notes,
    status,
    targetUserIds,
    targetAudience,
  } = req.body;

  const resolvedBigIdea = (bigIdea || title || '').trim();
  if (!resolvedBigIdea) {
    res.status(400).json({ error: 'A Big Idea ou título da proposta é obrigatório.' });
    return;
  }

  if (!suggestedDate) {
    res.status(400).json({ error: 'A data do calendário é obrigatória.' });
    return;
  }

  const now = new Date().toISOString();
  let resolvedRefId = referenceId;
  const cleanUrl = (externalRefUrl || '').trim();

  // Two-way sync: If externalRefUrl provided, verify or register in Base de Referências
  if (cleanUrl) {
    const existingRef = db.get('contentReferences').find(
      (r) => r.url.trim().replace(/\/$/, '') === cleanUrl.replace(/\/$/, '')
    );
    if (existingRef) {
      resolvedRefId = existingRef.id;
    } else {
      const newRef = {
        id: `ref_${Date.now()}`,
        title: resolvedBigIdea.slice(0, 80),
        url: cleanUrl,
        platform: 'Instagram',
        category: 'Geral',
        format: format || 'Reels',
        targetAudience: targetAudience || 'Ambos',
        description: `Adicionada automaticamente da Proposta Editorial (${suggestedDate}): ${resolvedBigIdea}`,
        notes: notes || '',
        tags: [format, funnelStage].filter(Boolean),
        createdAt: now,
        updatedAt: now,
      };
      db.update('contentReferences', (prev) => [newRef, ...prev]);
      resolvedRefId = newRef.id;
    }
  }

  const proposal = {
    id: `prp_${Date.now()}`,
    title: resolvedBigIdea,
    bigIdea: resolvedBigIdea,
    suggestedDate,
    theme: theme || '',
    format: format || 'Reels',
    funnelStage: funnelStage || 'TOFU',
    strategicGoal: strategicGoal || '',
    guidelines: guidelines || '',
    externalRefUrl: cleanUrl || '',
    referenceId: resolvedRefId || undefined,
    notes: notes || '',
    status: status || 'Sugerido',
    targetUserIds: targetUserIds || 'all',
    createdAt: now,
    updatedAt: now,
  };

  db.update('editorialProposals', (prev) => [proposal, ...prev]);
  res.status(201).json(proposal);
});

app.put('/api/editorial-proposals/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const proposal = db.get('editorialProposals').find((p) => p.id === id);
  if (!proposal) {
    res.status(404).json({ error: 'Proposta editorial não encontrada.' });
    return;
  }

  const {
    bigIdea,
    title,
    suggestedDate,
    theme,
    format,
    funnelStage,
    strategicGoal,
    guidelines,
    externalRefUrl,
    referenceId,
    notes,
    status,
    targetUserIds,
    targetAudience,
  } = req.body;

  const now = new Date().toISOString();
  let resolvedRefId = referenceId !== undefined ? referenceId : proposal.referenceId;
  const cleanUrl = externalRefUrl !== undefined ? externalRefUrl.trim() : proposal.externalRefUrl || '';

  // Two-way sync with Base de Referências
  if (cleanUrl) {
    const existingRef = db.get('contentReferences').find(
      (r) => r.url.trim().replace(/\/$/, '') === cleanUrl.replace(/\/$/, '')
    );
    if (existingRef) {
      resolvedRefId = existingRef.id;
    } else {
      const newRef = {
        id: `ref_${Date.now()}`,
        title: (bigIdea || title || proposal.bigIdea || '').slice(0, 80),
        url: cleanUrl,
        platform: 'Instagram',
        category: 'Geral',
        format: format || proposal.format || 'Reels',
        targetAudience: targetAudience || 'Ambos',
        description: `Adicionada da Proposta Editorial: ${bigIdea || title || proposal.bigIdea}`,
        notes: notes || '',
        tags: [format || proposal.format, funnelStage || proposal.funnelStage].filter(Boolean),
        createdAt: now,
        updatedAt: now,
      };
      db.update('contentReferences', (prev) => [newRef, ...prev]);
      resolvedRefId = newRef.id;
    }
  }

  const updatedProposal = {
    ...proposal,
    title: (bigIdea || title || proposal.title || '').trim(),
    bigIdea: (bigIdea || title || proposal.bigIdea || '').trim(),
    suggestedDate: suggestedDate !== undefined ? suggestedDate : proposal.suggestedDate,
    theme: theme !== undefined ? theme : proposal.theme,
    format: format !== undefined ? format : proposal.format,
    funnelStage: funnelStage !== undefined ? funnelStage : proposal.funnelStage,
    strategicGoal: strategicGoal !== undefined ? strategicGoal : proposal.strategicGoal,
    guidelines: guidelines !== undefined ? guidelines : proposal.guidelines,
    externalRefUrl: cleanUrl,
    referenceId: resolvedRefId,
    notes: notes !== undefined ? notes : proposal.notes,
    status: status !== undefined ? status : proposal.status,
    targetUserIds: targetUserIds !== undefined ? targetUserIds : proposal.targetUserIds,
    updatedAt: now,
  };

  db.update('editorialProposals', (prev) => prev.map((p) => (p.id === id ? updatedProposal : p)));
  res.json({ message: 'Proposta editorial atualizada com sucesso.', proposal: updatedProposal });
});

app.delete('/api/editorial-proposals/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('editorialProposals', (prev) => prev.filter((p) => p.id !== id));
  res.json({ message: 'Proposta excluída.' });
});

// Import proposal into mentee's individual editorial calendar as an independent copy
app.post('/api/editorial-proposals/:id/import', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const proposal = db.get('editorialProposals').find((p) => p.id === id);

  if (!proposal) {
    res.status(404).json({ error: 'Proposta editorial não encontrada.' });
    return;
  }

  const user = req.user!;
  const now = new Date().toISOString();

  const newPost = {
    id: `cal_${Date.now()}`,
    userId: user.id,
    title: proposal.bigIdea || proposal.title,
    plannedDate: proposal.suggestedDate || now.split('T')[0],
    format: proposal.format || 'Reels',
    theme: proposal.theme || proposal.funnelStage || 'Funil',
    goal: `${proposal.funnelStage || 'TOFU'} · ${proposal.strategicGoal || 'Engajamento'}`,
    status: 'Planejado' as const,
    scriptOrCaption: proposal.guidelines || '',
    referenceLinks: proposal.externalRefUrl || '',
    notes: proposal.notes ? `Observações da equipe: ${proposal.notes}` : '',
    fromProposalId: proposal.id,
    createdAt: now,
    updatedAt: now,
  };

  db.update('editorialCalendars', (prev) => [...prev, newPost]);
  res.status(201).json({ message: 'Proposta importada para seu calendário com sucesso!', post: newPost });
});

// My Editorial Calendar
app.get('/api/editorial-calendars', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const targetId = userId ? String(userId) : req.user!.id;

  if (!canAccessUserData(req, targetId)) {
    res.status(403).json({ error: 'Acesso não autorizado.' });
    return;
  }

  const calendars = db.get('editorialCalendars').filter((c) => c.userId === targetId);
  res.json(calendars);
});

app.post('/api/editorial-calendars', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, title, plannedDate, format, theme, goal, status, scriptOrCaption, referenceLinks, notes, fromProposalId } = req.body;
  const targetId = userId && req.user!.role === 'admin' ? userId : req.user!.id;

  if (!title || !plannedDate) {
    res.status(400).json({ error: 'Título e data planejada são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newPost = {
    id: `cal_${Date.now()}`,
    userId: targetId,
    title: title.trim(),
    plannedDate,
    format: format || 'Reels',
    theme: theme || '',
    goal: goal || '',
    status: status || 'Ideia',
    scriptOrCaption: scriptOrCaption || '',
    referenceLinks: referenceLinks || '',
    notes: notes || '',
    fromProposalId: fromProposalId || undefined,
    createdAt: now,
    updatedAt: now,
  };

  db.update('editorialCalendars', (prev) => [...prev, newPost]);
  res.status(201).json(newPost);
});

app.put('/api/editorial-calendars/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const post = db.get('editorialCalendars').find((c) => c.id === id);

  if (!post) {
    res.status(404).json({ error: 'Publicação não encontrada.' });
    return;
  }

  if (!canAccessUserData(req, post.userId)) {
    res.status(403).json({ error: 'Sem permissão para editar esta publicação.' });
    return;
  }

  const now = new Date().toISOString();
  db.update('editorialCalendars', (prev) =>
    prev.map((c) => (c.id === id ? { ...c, ...req.body, updatedAt: now } : c))
  );

  res.json({ message: 'Publicação do calendário atualizada.' });
});

app.delete('/api/editorial-calendars/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const post = db.get('editorialCalendars').find((c) => c.id === id);

  if (!post) {
    res.status(404).json({ error: 'Publicação não encontrada.' });
    return;
  }

  if (!canAccessUserData(req, post.userId)) {
    res.status(403).json({ error: 'Sem permissão para excluir esta publicação.' });
    return;
  }

  db.update('editorialCalendars', (prev) => prev.filter((c) => c.id !== id));
  res.json({ message: 'Publicação excluída.' });
});

// Content References (Banco Central)
app.get('/api/content-references', authenticateToken, (_req, res) => {
  const refs = db.get('contentReferences');
  res.json(refs);
});

app.post('/api/content-references', authenticateToken, requireAdmin, (req, res) => {
  const { title, url, platform, category, format, targetAudience, description, notes, tags } = req.body;
  if (!url || typeof url !== 'string' || !url.trim()) {
    res.status(400).json({ error: 'O link externo da publicação é obrigatório.' });
    return;
  }

  const cleanUrl = url.trim();
  const now = new Date().toISOString();
  const audience = targetAudience === 'Escritores' || targetAudience === 'Ilustradores' || targetAudience === 'Ambos'
    ? targetAudience
    : 'Ambos';

  const newRef = {
    id: `ref_${Date.now()}`,
    title: (title || description || cleanUrl).slice(0, 80),
    url: cleanUrl,
    platform: platform || 'Instagram',
    category: category || 'Geral',
    format: format || 'Reels',
    targetAudience: audience,
    description: description || '',
    notes: notes || '',
    tags: Array.isArray(tags) ? tags : [format || 'Reels', audience],
    createdAt: now,
    updatedAt: now,
  };

  db.update('contentReferences', (prev) => [newRef, ...prev]);
  res.status(201).json(newRef);
});

app.put('/api/content-references/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const ref = db.get('contentReferences').find((r) => r.id === id);
  if (!ref) {
    res.status(404).json({ error: 'Referência não encontrada.' });
    return;
  }

  const { title, url, platform, category, format, targetAudience, description, notes, tags } = req.body;
  const now = new Date().toISOString();

  const updatedRef = {
    ...ref,
    title: title !== undefined ? title : ref.title,
    url: url !== undefined ? url.trim() : ref.url,
    platform: platform !== undefined ? platform : ref.platform,
    category: category !== undefined ? category : ref.category,
    format: format !== undefined ? format : ref.format,
    targetAudience: targetAudience !== undefined ? targetAudience : ref.targetAudience || 'Ambos',
    description: description !== undefined ? description : ref.description,
    notes: notes !== undefined ? notes : ref.notes,
    tags: tags !== undefined ? tags : ref.tags,
    updatedAt: now,
  };

  db.update('contentReferences', (prev) => prev.map((r) => (r.id === id ? updatedRef : r)));
  res.json({ message: 'Referência atualizada com sucesso.', reference: updatedRef });
});

app.delete('/api/content-references/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('contentReferences', (prev) => prev.filter((r) => r.id !== id));
  res.json({ message: 'Referência excluída com sucesso.' });
});

// Bloco de Ideias
app.get('/api/ideas', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const targetId = userId && req.user!.role === 'admin' ? String(userId) : req.user!.id;

  const ideas = db.get('ideas').filter((i) => i.userId === targetId);
  res.json(ideas);
});

app.post('/api/ideas', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { text, tags, notes, userId } = req.body;
  const targetId = userId && req.user!.role === 'admin' ? userId : req.user!.id;

  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'O texto da ideia é obrigatório.' });
    return;
  }

  const now = new Date().toISOString();
  const newIdea = {
    id: `ida_${Date.now()}`,
    userId: targetId,
    text: text.trim(),
    tags: Array.isArray(tags) ? tags : [],
    notes: notes || '',
    status: 'ativa' as const,
    createdAt: now,
    updatedAt: now,
  };

  db.update('ideas', (prev) => [newIdea, ...prev]);
  res.status(201).json(newIdea);
});

app.put('/api/ideas/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const idea = db.get('ideas').find((i) => i.id === id);

  if (!idea) {
    res.status(404).json({ error: 'Ideia não encontrada.' });
    return;
  }

  if (!canAccessUserData(req, idea.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  const now = new Date().toISOString();
  db.update('ideas', (prev) =>
    prev.map((i) => (i.id === id ? { ...i, ...req.body, updatedAt: now } : i))
  );

  res.json({ message: 'Ideia atualizada.' });
});

app.delete('/api/ideas/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const idea = db.get('ideas').find((i) => i.id === id);

  if (!idea) {
    res.status(404).json({ error: 'Ideia não encontrada.' });
    return;
  }

  if (!canAccessUserData(req, idea.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  db.update('ideas', (prev) => prev.filter((i) => i.id !== id));
  res.json({ message: 'Ideia excluída.' });
});

// ==========================================
// ESCRITA: LIVROS E PREVISIBILIDADE
// ==========================================
app.get('/api/books', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const targetId = userId && req.user!.role === 'admin' ? String(userId) : req.user!.id;

  const books = db.get('books').filter((b) => b.userId === targetId);
  res.json(books);
});

app.post('/api/books', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, title, subtitle, coverUrl, synopsis, publicationYear, publisher, isbn, genre, buyLinks, notes, galleryUrls } = req.body;
  const targetId = userId && req.user!.role === 'admin' ? userId : req.user!.id;

  if (!title || !synopsis) {
    res.status(400).json({ error: 'Título e sinopse do livro são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newBook = {
    id: `bok_${Date.now()}`,
    userId: targetId,
    title: title.trim(),
    subtitle: subtitle || '',
    coverUrl: coverUrl || '',
    synopsis: synopsis.trim(),
    publicationYear: publicationYear || new Date().getFullYear().toString(),
    publisher: publisher || '',
    isbn: isbn || '',
    genre: genre || 'Literatura',
    buyLinks: buyLinks || '',
    notes: notes || '',
    galleryUrls: galleryUrls || [],
    createdAt: now,
    updatedAt: now,
  };

  db.update('books', (prev) => [...prev, newBook]);
  res.status(201).json(newBook);
});

app.put('/api/books/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const book = db.get('books').find((b) => b.id === id);

  if (!book) {
    res.status(404).json({ error: 'Livro não encontrado.' });
    return;
  }

  if (!canAccessUserData(req, book.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  const now = new Date().toISOString();
  db.update('books', (prev) => prev.map((b) => (b.id === id ? { ...b, ...req.body, updatedAt: now } : b)));
  res.json({ message: 'Livro atualizado.' });
});

app.delete('/api/books/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const book = db.get('books').find((b) => b.id === id);

  if (!book) {
    res.status(404).json({ error: 'Livro não encontrado.' });
    return;
  }

  if (!canAccessUserData(req, book.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  db.update('books', (prev) => prev.filter((b) => b.id !== id));
  res.json({ message: 'Livro excluído.' });
});

// Publication Projects
app.get('/api/projects', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const targetId = userId && req.user!.role === 'admin' ? String(userId) : req.user!.id;

  const projects = db.get('projects').filter((p) => p.userId === targetId);
  res.json(projects);
});

app.post('/api/projects', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, provisionalTitle, description, currentStage, estimatedConclusion, estimatedSubmission, estimatedPublication, notes, nextPlannedAction } = req.body;
  const targetId = userId && req.user!.role === 'admin' ? userId : req.user!.id;

  if (!provisionalTitle) {
    res.status(400).json({ error: 'Título provisório do projeto é obrigatório.' });
    return;
  }

  const now = new Date().toISOString();
  const newProject = {
    id: `prj_${Date.now()}`,
    userId: targetId,
    provisionalTitle: provisionalTitle.trim(),
    description: description || '',
    currentStage: currentStage || 'Primeiro rascunho',
    estimatedConclusion: estimatedConclusion || '',
    estimatedSubmission: estimatedSubmission || '',
    estimatedPublication: estimatedPublication || '',
    notes: notes || '',
    nextPlannedAction: nextPlannedAction || '',
    createdAt: now,
    updatedAt: now,
  };

  db.update('projects', (prev) => [...prev, newProject]);
  res.status(201).json(newProject);
});

app.put('/api/projects/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const prj = db.get('projects').find((p) => p.id === id);

  if (!prj) {
    res.status(404).json({ error: 'Projeto não encontrado.' });
    return;
  }

  if (!canAccessUserData(req, prj.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  const now = new Date().toISOString();
  db.update('projects', (prev) => prev.map((p) => (p.id === id ? { ...p, ...req.body, updatedAt: now } : p)));
  res.json({ message: 'Projeto atualizado.' });
});

app.delete('/api/projects/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const prj = db.get('projects').find((p) => p.id === id);

  if (!prj) {
    res.status(404).json({ error: 'Projeto não encontrado.' });
    return;
  }

  if (!canAccessUserData(req, prj.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  db.update('projects', (prev) => prev.filter((p) => p.id !== id));
  res.json({ message: 'Projeto excluído.' });
});

// ==========================================
// MENTORIAS INDIVIDUAIS: DEVOLUTIVAS, CHECKPOINTS, AGENDAMENTOS, TAREFAS, METAS
// ==========================================

// Devolutivas
app.get('/api/devolutivas', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? String(userId) : user.id;

  const devolutivas = db.get('devolutivas').filter((d) => d.userId === targetId);

  if (user.role === 'admin') {
    res.json(devolutivas);
    return;
  }

  // Mentee sees only published devolutivas and NEVER sees internalNotes!
  const sanitized = devolutivas
    .filter((d) => d.isPublishedToMentee)
    .map((d) => ({
      ...d,
      internalNotes: undefined, // Stripped for security and privacy!
    }));

  res.json(sanitized);
});

app.post('/api/devolutivas', authenticateToken, requireAdmin, (req, res) => {
  const { userId, sessionDate, title, mainText, pointsOfAttention, recommendations, nextSteps, attachments, internalNotes, isPublishedToMentee } = req.body;

  if (!userId || !title || !sessionDate) {
    res.status(400).json({ error: 'Mentorado, data da sessão e título são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newDev = {
    id: `dev_${Date.now()}`,
    userId,
    sessionDate,
    title: title.trim(),
    mainText: mainText || '',
    pointsOfAttention: pointsOfAttention || '',
    recommendations: recommendations || '',
    nextSteps: nextSteps || '',
    attachments: attachments || [],
    internalNotes: internalNotes || '',
    isPublishedToMentee: isPublishedToMentee !== undefined ? isPublishedToMentee : true,
    createdAt: now,
    updatedAt: now,
  };

  db.update('devolutivas', (prev) => [newDev, ...prev]);
  res.status(201).json(newDev);
});

app.put('/api/devolutivas/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const now = new Date().toISOString();
  db.update('devolutivas', (prev) => prev.map((d) => (d.id === id ? { ...d, ...req.body, updatedAt: now } : d)));
  res.json({ message: 'Devolutiva atualizada.' });
});

app.delete('/api/devolutivas/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('devolutivas', (prev) => prev.filter((d) => d.id !== id));
  res.json({ message: 'Devolutiva excluída.' });
});

// Checkpoint templates & submissions
app.get('/api/checkpoints', authenticateToken, (req: AuthenticatedRequest, res) => {
  const checkpoints = db.get('checkpoints');
  const user = req.user!;

  if (user.role === 'admin') {
    res.json(checkpoints);
    return;
  }

  res.json(checkpoints.filter((c) => c.isPublished));
});

app.post('/api/checkpoints', authenticateToken, requireAdmin, (req, res) => {
  const { title, description, questions, isPublished } = req.body;
  if (!title || !Array.isArray(questions)) {
    res.status(400).json({ error: 'Título e perguntas são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newForm = {
    id: `chk_${Date.now()}`,
    title: title.trim(),
    description: description || '',
    questions,
    isPublished: isPublished !== undefined ? isPublished : true,
    createdAt: now,
    updatedAt: now,
  };

  db.update('checkpoints', (prev) => [...prev, newForm]);
  res.status(201).json(newForm);
});

// Checkpoint submissions
app.get('/api/checkpoint-submissions', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, checkpointId } = req.query;
  const user = req.user!;
  let submissions = db.get('checkpointSubmissions');

  if (user.role !== 'admin') {
    submissions = submissions.filter((s) => s.userId === user.id);
  } else if (userId) {
    submissions = submissions.filter((s) => s.userId === String(userId));
  }

  if (checkpointId) {
    submissions = submissions.filter((s) => s.checkpointId === String(checkpointId));
  }

  res.json(submissions);
});

app.post('/api/checkpoint-submissions', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { checkpointId, answers, status } = req.body;
  const user = req.user!;

  if (!checkpointId || !answers) {
    res.status(400).json({ error: 'Checkpoint e respostas são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const submissions = db.get('checkpointSubmissions');
  const existing = submissions.find((s) => s.checkpointId === checkpointId && s.userId === user.id);

  if (existing) {
    const updated = {
      ...existing,
      answers,
      status: status || 'submitted',
      submittedAt: status === 'submitted' ? now : existing.submittedAt,
      updatedAt: now,
    };
    db.update('checkpointSubmissions', (prev) =>
      prev.map((s) => (s.id === existing.id ? updated : s))
    );
    res.json(updated);
  } else {
    const newSubmission = {
      id: `sub_${Date.now()}`,
      checkpointId,
      userId: user.id,
      answers,
      status: status || 'submitted',
      submittedAt: status === 'submitted' ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.update('checkpointSubmissions', (prev) => [...prev, newSubmission]);
    res.status(201).json(newSubmission);
  }
});

// Appointments (Agendamentos)
app.get('/api/appointments', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;
  let appointments = db.get('appointments');

  if (user.role === 'admin') {
    if (userId) {
      appointments = appointments.filter((a) => a.userId === String(userId));
    }
  } else {
    appointments = appointments.filter((a) => a.userId === user.id);
  }

  res.json(appointments.sort((a, b) => b.date.localeCompare(a.date)));
});

app.post('/api/appointments', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, date, time, durationMinutes, notes, meetUrl } = req.body;
  const user = req.user!;
  const targetUserId = user.role === 'admin' && userId ? userId : user.id;

  if (!date || !time) {
    res.status(400).json({ error: 'Data e horário são obrigatórios.' });
    return;
  }

  // Conflict check: Check if another confirmed appointment already exists for the same date and time
  const existingConfirmed = db.get('appointments').find(
    (a) => a.date === date && a.time === time && a.status === 'Confirmado'
  );

  if (existingConfirmed) {
    res.status(409).json({
      error: 'Já existe uma mentoria confirmada neste mesmo horário. Por favor, escolha outro horário disponível.',
    });
    return;
  }

  const now = new Date().toISOString();
  const targetUserObj = db.get('users').find((u) => u.id === targetUserId);

  const newAppt = {
    id: `apt_${Date.now()}`,
    userId: targetUserId,
    userName: targetUserObj?.fullName || 'Mentorado',
    date,
    time,
    durationMinutes: durationMinutes || 60,
    meetUrl: meetUrl || '',
    status: user.role === 'admin' ? ('Confirmado' as const) : ('Solicitado' as const),
    notes: notes || '',
    requestedBy: user.role === 'admin' ? ('team' as const) : ('mentee' as const),
    createdAt: now,
    updatedAt: now,
  };

  db.update('appointments', (prev) => [...prev, newAppt]);
  res.status(201).json(newAppt);
});

app.put('/api/appointments/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const appt = db.get('appointments').find((a) => a.id === id);

  if (!appt) {
    res.status(404).json({ error: 'Agendamento não encontrado.' });
    return;
  }

  const user = req.user!;
  if (!canAccessUserData(req, appt.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  // If mentee is updating, they cannot confirm their own appointment
  const updates = { ...req.body };
  if (user.role !== 'admin' && updates.status === 'Confirmado' && appt.status !== 'Confirmado') {
    delete updates.status;
  }

  const now = new Date().toISOString();
  db.update('appointments', (prev) =>
    prev.map((a) => (a.id === id ? { ...a, ...updates, updatedAt: now } : a))
  );

  res.json({ message: 'Agendamento atualizado.' });
});

// Tasks (Tarefas)
app.get('/api/tasks', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? String(userId) : user.id;

  const tasks = db.get('tasks').filter((t) => t.userId === targetId);
  res.json(tasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
});

app.post('/api/tasks', authenticateToken, requireAdmin, (req: AuthenticatedRequest, res) => {
  const { userId, title, description, dueDate, priority, status, notes } = req.body;
  if (!userId || !title || !dueDate) {
    res.status(400).json({ error: 'Mentorado, título e prazo da tarefa são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newTask = {
    id: `tsk_${Date.now()}`,
    userId,
    title: title.trim(),
    description: description || '',
    dueDate,
    priority: priority || 'Média',
    status: status || 'Pendente',
    assignedBy: req.user!.fullName,
    notes: notes || '',
    createdAt: now,
    updatedAt: now,
  };

  db.update('tasks', (prev) => [...prev, newTask]);
  res.status(201).json(newTask);
});

app.put('/api/tasks/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const task = db.get('tasks').find((t) => t.id === id);

  if (!task) {
    res.status(404).json({ error: 'Tarefa não encontrada.' });
    return;
  }

  if (!canAccessUserData(req, task.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  const now = new Date().toISOString();
  db.update('tasks', (prev) => prev.map((t) => (t.id === id ? { ...t, ...req.body, updatedAt: now } : t)));
  res.json({ message: 'Tarefa atualizada.' });
});

app.delete('/api/tasks/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('tasks', (prev) => prev.filter((t) => t.id !== id));
  res.json({ message: 'Tarefa excluída.' });
});

// Goals (Metas)
app.get('/api/goals', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? String(userId) : user.id;

  const goals = db.get('goals').filter((g) => g.userId === targetId);
  res.json(goals);
});

app.post('/api/goals', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, title, description, period, deadline, progressPercent, status, notes } = req.body;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? userId : user.id;

  if (!title || !deadline) {
    res.status(400).json({ error: 'Título e prazo da meta são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newGoal = {
    id: `gol_${Date.now()}`,
    userId: targetId,
    title: title.trim(),
    description: description || '',
    period: period || 'Mensal',
    deadline,
    progressPercent: progressPercent !== undefined ? Number(progressPercent) : 0,
    status: status || 'Em andamento',
    notes: notes || '',
    updatesHistory: [
      {
        date: now.split('T')[0],
        note: 'Meta cadastrada.',
        progress: progressPercent || 0,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  db.update('goals', (prev) => [...prev, newGoal]);
  res.status(201).json(newGoal);
});

app.put('/api/goals/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const goal = db.get('goals').find((g) => g.id === id);

  if (!goal) {
    res.status(404).json({ error: 'Meta não encontrada.' });
    return;
  }

  if (!canAccessUserData(req, goal.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  const now = new Date().toISOString();
  const updates = { ...req.body };

  // Append to history if progress or note changed
  if (updates.progressPercent !== undefined && updates.progressPercent !== goal.progressPercent) {
    const historyEntry = {
      date: now.split('T')[0],
      note: updates.updateNote || `Progresso atualizado para ${updates.progressPercent}%`,
      progress: Number(updates.progressPercent),
    };
    updates.updatesHistory = [...(goal.updatesHistory || []), historyEntry];
  }

  db.update('goals', (prev) => prev.map((g) => (g.id === id ? { ...g, ...updates, updatedAt: now } : g)));
  res.json({ message: 'Meta atualizada.' });
});

// ==========================================
// MANAGEMENT (GESTAO): PORTFOLIO, CONTRATOS, FOTOS
// ==========================================

// Contract templates
app.get('/api/contract-templates', authenticateToken, (_req, res) => {
  res.json(db.get('contractTemplates'));
});

app.post('/api/contract-templates', authenticateToken, requireAdmin, (req, res) => {
  const { title, description, fileUrl, fileName } = req.body;
  if (!title || !fileUrl) {
    res.status(400).json({ error: 'Título e arquivo são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const newTmpl = {
    id: `tmpl_${Date.now()}`,
    title: title.trim(),
    description: description || '',
    fileUrl,
    fileName: fileName || 'Documento.pdf',
    updatedAt: now,
    createdAt: now,
  };

  db.update('contractTemplates', (prev) => [...prev, newTmpl]);
  res.status(201).json(newTmpl);
});

app.delete('/api/contract-templates/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update('contractTemplates', (prev) => prev.filter((t) => t.id !== id));
  res.json({ message: 'Modelo excluído.' });
});

// Professional photos
app.get('/api/professional-photos', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? String(userId) : user.id;

  const photos = db.get('professionalPhotos').filter((p) => p.userId === 'all' || p.userId === targetId);
  res.json(photos);
});

app.post('/api/professional-photos', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, title, description, photoUrl } = req.body;
  const user = req.user!;
  const targetUserId = user.role === 'admin' && userId ? userId : user.id;

  if (!photoUrl) {
    res.status(400).json({ error: 'A foto é obrigatória.' });
    return;
  }

  const newPhoto = {
    id: `pht_${Date.now()}`,
    userId: targetUserId,
    title: title || 'Foto Profissional',
    description: description || '',
    photoUrl,
    createdAt: new Date().toISOString(),
  };

  db.update('professionalPhotos', (prev) => [...prev, newPhoto]);
  res.status(201).json(newPhoto);
});

app.delete('/api/professional-photos/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const photo = db.get('professionalPhotos').find((p) => p.id === id);

  if (!photo) {
    res.status(404).json({ error: 'Foto não encontrada.' });
    return;
  }

  if (photo.userId !== 'all' && !canAccessUserData(req, photo.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  db.update('professionalPhotos', (prev) => prev.filter((p) => p.id !== id));
  res.json({ message: 'Foto excluída.' });
});

// Portfolio items
app.get('/api/portfolio', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? String(userId) : user.id;

  const items = db.get('portfolioItems').filter((p) => p.userId === targetId);
  res.json(items);
});

app.post('/api/portfolio', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId, title, description, mediaUrl, linkUrl, category } = req.body;
  const user = req.user!;
  const targetId = userId && user.role === 'admin' ? userId : user.id;

  if (!title) {
    res.status(400).json({ error: 'Título é obrigatório.' });
    return;
  }

  const newItem = {
    id: `ptf_${Date.now()}`,
    userId: targetId,
    title: title.trim(),
    description: description || '',
    mediaUrl: mediaUrl || '',
    linkUrl: linkUrl || '',
    category: category || 'Geral',
    createdAt: new Date().toISOString(),
  };

  db.update('portfolioItems', (prev) => [...prev, newItem]);
  res.status(201).json(newItem);
});

app.delete('/api/portfolio/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const item = db.get('portfolioItems').find((p) => p.id === id);

  if (!item) {
    res.status(404).json({ error: 'Item não encontrado.' });
    return;
  }

  if (!canAccessUserData(req, item.userId)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  db.update('portfolioItems', (prev) => prev.filter((p) => p.id !== id));
  res.json({ message: 'Item excluído.' });
});

// ==========================================
// FINANCIAL (ÁREA FINANCEIRA)
// ==========================================
app.get('/api/financial', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { userId } = req.query;
  const user = req.user!;

  if (user.role === 'admin') {
    const all = db.get('financialRecords');
    if (userId) {
      const single = all.find((f) => f.userId === String(userId));
      res.json(single || null);
    } else {
      res.json(all);
    }
    return;
  }

  // Mentee role: MUST check if financial visibility is enabled by team
  const menteeRecord = db.get('financialRecords').find((f) => f.userId === user.id);
  if (!menteeRecord || !menteeRecord.isVisibleToMentee) {
    res.status(403).json({
      error: 'As informações financeiras da sua mentoria ainda não foram disponibilizadas para visualização no portal.',
      visible: false,
    });
    return;
  }

  res.json(menteeRecord);
});

app.post('/api/financial', authenticateToken, requireAdmin, (req, res) => {
  const { userId, contractValue, contractConditions, installmentsCount, installmentValue, dueDates, installments, status, administrativeNotes, isVisibleToMentee } = req.body;

  if (!userId || contractValue === undefined) {
    res.status(400).json({ error: 'Mentorado e valor contratado são obrigatórios.' });
    return;
  }

  const now = new Date().toISOString();
  const existing = db.get('financialRecords').find((f) => f.userId === userId);

  const record = {
    id: existing?.id || `fin_${Date.now()}`,
    userId,
    contractValue: Number(contractValue),
    contractConditions: contractConditions || '',
    installmentsCount: Number(installmentsCount || 1),
    installmentValue: Number(installmentValue || contractValue),
    dueDates: dueDates || [],
    installments: installments || [],
    status: status || 'Em dia',
    administrativeNotes: administrativeNotes || '',
    isVisibleToMentee: Boolean(isVisibleToMentee),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  db.update('financialRecords', (prev) => {
    if (existing) {
      return prev.map((f) => (f.id === existing.id ? record : f));
    }
    return [...prev, record];
  });

  res.json({ message: 'Registro financeiro salvo.', record });
});

// ==========================================
// AI FEATURES (IA EDITORIAL & RESUMO DE MENTORADO)
// ==========================================

// POST /api/ai/editorial-assist
app.post('/api/ai/editorial-assist', authenticateToken, async (req: AuthenticatedRequest, res) => {
  const { action, ideaText, theme, format, strategicGoal, includeBrandManual } = req.body;
  const user = req.user!;

  let brandContext = '';
  if (includeBrandManual) {
    const manual = db.get('brandManuals').find((m) => m.userId === user.id);
    if (manual) {
      brandContext = `${manual.title}: ${manual.description}`;
    }
  }

  // If repetition detection is requested, fetch existing posts authorized for user
  let existingPosts: { title: string; theme: string; format?: string; date?: string }[] = [];
  if (action === 'detect_repetition') {
    const userCalendars = db.get('editorialCalendars').filter((c) => c.userId === user.id);
    existingPosts = userCalendars.map((c) => ({
      title: c.title,
      theme: c.theme,
      format: c.format,
      date: c.plannedDate,
    }));
  }

  try {
    const aiResult = await runEditorialAI({
      action,
      ideaText,
      theme,
      format,
      strategicGoal,
      brandContext,
      existingPosts,
    });
    res.json(aiResult);
  } catch (err: any) {
    console.error('Error in editorial AI:', err);
    res.status(500).json({ error: 'Falha ao processar solicitação de IA. Tente novamente mais tarde.' });
  }
});

// POST /api/ai/mentee-summary/:id
app.post('/api/ai/mentee-summary/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  const user = db.get('users').find((u) => u.id === id);

  if (!user) {
    res.status(404).json({ error: 'Mentorado não encontrado.' });
    return;
  }

  const books = db.get('books').filter((b) => b.userId === id).map((b) => ({
    title: b.title,
    year: b.publicationYear,
    publisher: b.publisher,
    genre: b.genre,
  }));

  const projects = db.get('projects').filter((p) => p.userId === id).map((p) => ({
    provisionalTitle: p.provisionalTitle,
    stage: p.currentStage,
    estimatedPub: p.estimatedPublication,
    nextAction: p.nextPlannedAction,
  }));

  const goals = db.get('goals').filter((g) => g.userId === id).map((g) => ({
    title: g.title,
    period: g.period,
    progress: g.progressPercent,
    status: g.status,
  }));

  const tasks = db.get('tasks').filter((t) => t.userId === id).map((t) => ({
    title: t.title,
    status: t.status,
    dueDate: t.dueDate,
    priority: t.priority,
  }));

  const devolutivas = db.get('devolutivas').filter((d) => d.userId === id).map((d) => ({
    date: d.sessionDate,
    title: d.title,
    points: d.pointsOfAttention,
    nextSteps: d.nextSteps,
    internalNotes: d.internalNotes,
  }));

  const checkpoints = db.get('checkpointSubmissions').filter((c) => c.userId === id).map((c) => ({
    date: c.submittedAt || c.createdAt,
    summary: JSON.stringify(c.answers),
  }));

  const appointments = db.get('appointments').filter((a) => a.userId === id).map((a) => ({
    date: a.date,
    status: a.status,
    notes: a.notes,
  }));

  try {
    const summaryAI = await generateMenteeSummaryAI({
      fullName: user.fullName,
      specialty: user.specialty,
      bio: user.bio,
      books,
      projects,
      goals,
      tasks,
      devolutivas,
      checkpoints,
      appointments,
    });

    const now = new Date().toISOString();
    const storedSummary = {
      id: `sum_${Date.now()}`,
      userId: id,
      generatedAt: now,
      ...summaryAI,
    };

    db.update('aiSummaries', (prev) => [
      storedSummary,
      ...prev.filter((s) => s.userId !== id),
    ]);

    res.json(storedSummary);
  } catch (err: any) {
    console.error('Error generating mentee summary:', err);
    res.status(500).json({ error: 'Falha ao gerar resumo do mentorado via IA.' });
  }
});

// ==========================================
// VITE DEV SERVER / PRODUCTION STATIC
// ==========================================
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const DIST_DIR = path.resolve(process.cwd(), 'dist');
    app.use(express.static(DIST_DIR));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n======================================================`);
    console.log(`  Plano Diretor | GC Estratégias Literárias Server`);
    console.log(`  Rodando na porta ${PORT} [${isProd ? 'PROD' : 'DEV'}]`);
    console.log(`======================================================\n`);
  });
}

startServer().catch((err) => {
  console.error('Falha fatal ao iniciar o servidor:', err);
  process.exit(1);
});
