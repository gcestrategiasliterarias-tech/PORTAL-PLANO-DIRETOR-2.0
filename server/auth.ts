import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { db, verifyPassword, hashPassword, normalizeName, type StoredUser } from './db.ts';
import type { UserPublicProfile } from '../src/types/index.ts';

export interface AuthenticatedRequest extends Request {
  user?: StoredUser;
  token?: string;
}

// Session timeout: 7 days
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

// In-memory rate limiting / lockout disabled per requirement:
// Users can retry login immediately without any waiting period or temporary lockout.
export function checkRateLimit(_ipOrKey: string): { blocked: boolean; waitSeconds?: number } {
  return { blocked: false };
}

export function recordFailedAttempt(_ipOrKey: string) {
  // Lockout disabled - no-op
}

export function clearFailedAttempts(_ipOrKey: string) {
  // Lockout disabled - no-op
}

// Generate secure random session token
export function createSessionToken(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS).toISOString();

  db.update('sessions', (sessions) => {
    // Keep only non-expired sessions
    const active = sessions.filter((s) => new Date(s.expiresAt).getTime() > Date.now());
    return [...active, { token, userId, createdAt: now.toISOString(), expiresAt }];
  });

  return token;
}

export function destroySession(token: string): void {
  db.update('sessions', (sessions) => sessions.filter((s) => s.token !== token));
}

export function toPublicProfile(user: StoredUser): UserPublicProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    recoveryEmail: user.recoveryEmail,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    phone: user.phone,
    specialty: user.specialty,
    createdAt: user.createdAt,
  };
}

// Authentication middleware
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    res.status(401).json({ error: 'Autenticação necessária. Faça login para continuar.' });
    return;
  }

  const sessions = db.get('sessions');
  const session = sessions.find((s) => s.token === token);

  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    res.status(401).json({ error: 'Sessão expirada ou inválida. Por favor, faça login novamente.' });
    return;
  }

  const users = db.get('users');
  const user = users.find((u) => u.id === session.userId);

  if (!user) {
    res.status(401).json({ error: 'Usuário não encontrado.' });
    return;
  }

  if (user.status === 'suspended') {
    res.status(403).json({ error: 'Sua conta está suspensa. Entre em contato com a equipe do Plano Diretor.' });
    return;
  }

  if (user.status === 'pending') {
    res.status(403).json({
      error: 'Cadastro realizado! Sua conta está aguardando a aprovação da equipe do Plano Diretor. Assim que seu acesso for liberado, você poderá entrar no portal.',
    });
    return;
  }

  req.user = user;
  req.token = token;
  next();
}

// Middleware: Require Admin role
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Acesso restrito à equipe do Plano Diretor.' });
    return;
  }
  next();
}

// Helper to sanitize mentee access to private data
export function canAccessUserData(req: AuthenticatedRequest, targetUserId: string): boolean {
  if (!req.user) return false;
  if (req.user.role === 'admin') return true;
  return req.user.id === targetUserId;
}
