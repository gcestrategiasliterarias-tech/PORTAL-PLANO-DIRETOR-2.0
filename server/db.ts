import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  User,
  Notice,
  CalendarEvent,
  Course,
  CourseContent,
  BrandManual,
  EditorialProposal,
  EditorialPost,
  ContentReference,
  IdeaItem,
  PublishedBook,
  PublicationProject,
  Devolutiva,
  CheckpointForm,
  CheckpointSubmission,
  Appointment,
  TaskItem,
  GoalItem,
  FinancialRecord,
  ContractTemplate,
  PortfolioItem,
  ProfessionalPhoto,
  MenteeAISummary,
} from '../src/types/index.ts';

export interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface StoredRecoveryToken {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface StoredUser extends User {
  passwordHash: string;
  salt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  sessions: StoredSession[];
  recoveryTokens: StoredRecoveryToken[];
  notices: Notice[];
  events: CalendarEvent[];
  courses: Course[];
  courseContents: CourseContent[];
  brandManuals: BrandManual[];
  editorialProposals: EditorialProposal[];
  editorialCalendars: EditorialPost[];
  contentReferences: ContentReference[];
  ideas: IdeaItem[];
  books: PublishedBook[];
  projects: PublicationProject[];
  devolutivas: Devolutiva[];
  checkpoints: CheckpointForm[];
  checkpointSubmissions: CheckpointSubmission[];
  appointments: Appointment[];
  tasks: TaskItem[];
  goals: GoalItem[];
  financialRecords: FinancialRecord[];
  contractTemplates: ContractTemplate[];
  portfolioItems: PortfolioItem[];
  professionalPhotos: ProfessionalPhoto[];
  aiSummaries: MenteeAISummary[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Name normalizer: lowercase, trim, collapse repeated whitespaces
export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

// Password hashing using PBKDF2 with SHA-512
export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const chosenSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, chosenSalt, 100000, 64, 'sha512').toString('hex');
  return { hash, salt: chosenSalt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}

function getInitialDatabase(): DatabaseSchema {
  const now = new Date().toISOString();

  // Initial provisioned admin accounts for Gisella Cassol and Milena Barlavento
  // Default secure provisioning: set with a secure initial password that can be updated
  const gisellaHash = hashPassword('PlanoDiretor2026!');
  const milenaHash = hashPassword('PlanoDiretor2026!');

  const initialAdmins: StoredUser[] = [
    {
      id: 'usr_admin_gisella',
      fullName: 'Gisella Cassol',
      normalizedName: normalizeName('Gisella Cassol'),
      role: 'admin',
      status: 'approved',
      recoveryEmail: 'gisella@gcestrategiasliterarias.com.br',
      specialty: 'Equipe',
      bio: 'Diretora e Mentora Principal da GC Estratégias Literárias.',
      passwordHash: gisellaHash.hash,
      salt: gisellaHash.salt,
      createdAt: now,
      approvedAt: now,
    },
    {
      id: 'usr_admin_milena',
      fullName: 'Milena Barlavento',
      normalizedName: normalizeName('Milena Barlavento'),
      role: 'admin',
      status: 'approved',
      recoveryEmail: 'milena@gcestrategiasliterarias.com.br',
      specialty: 'Equipe',
      bio: 'Coordenadora e Mentora da GC Estratégias Literárias.',
      passwordHash: milenaHash.hash,
      salt: milenaHash.salt,
      createdAt: now,
      approvedAt: now,
    },
  ];

  // The 9 mandatory initial courses requested in prompt
  const initialCourses: Course[] = [
    {
      id: 'crs_1',
      title: 'Aulas tira-dúvidas',
      description: 'Encontros ao vivo e gravações para esclarecimento de dúvidas e alinhamentos.',
      order: 1,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_2',
      title: 'Oficina de escrita criativa',
      description: 'Práticas de escrita, construção de personagens, enredo e ritmo narrativo.',
      order: 2,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_3',
      title: 'Desafios do mês',
      description: 'Metas e exercícios práticos para manter o ritmo e a produção contínua.',
      order: 3,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_4',
      title: 'Calendário de aulas',
      description: 'Programação completa de encontros, cronogramas e datas especiais.',
      order: 4,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_5',
      title: 'Anúncios mensais',
      description: 'Comunicados oficiais, atualizações do programa e destaques dos mentorados.',
      order: 5,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_6',
      title: 'Bate-papo com especialista',
      description: 'Convidados do mercado editorial, editores, agentes e capistas.',
      order: 6,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_7',
      title: 'Tutorias de vídeo',
      description: 'Orientações práticas de gravação, Reels, iluminação e presença em vídeo.',
      order: 7,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_8',
      title: 'Pitch de vendas',
      description: 'Apresentação comercial do livro para editoras tradicionais e leitores.',
      order: 8,
      published: true,
      isArchived: false,
      createdAt: now,
    },
    {
      id: 'crs_9',
      title: 'Proposta de Calendário Editorial',
      description: 'Diretrizes gerais e estratégias mensais de conteúdo para autores e ilustradores.',
      order: 9,
      published: true,
      isArchived: false,
      createdAt: now,
    },
  ];

  // Initial reference content
  const initialReferences: ContentReference[] = [
    {
      id: 'ref_1',
      title: 'Estrutura de Carrossel de Bastidores Literários',
      url: 'https://instagram.com/gcestrategiasliterarias',
      platform: 'Instagram',
      category: 'Bastidores',
      format: 'Carrossel',
      targetAudience: 'Ambos',
      description: 'Demonstração de como mostrar o processo criativo de um livro sem dar spoilers da história.',
      notes: 'Excelente para engajamento e gerar curiosidade no público leitor.',
      tags: ['bastidores', 'carrossel', 'processocriativo'],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ref_2',
      title: 'Reels: 3 Erros Comuns ao Enviar Originais para Editoras',
      url: 'https://instagram.com/gcestrategiasliterarias',
      platform: 'Instagram',
      category: 'Carreira',
      format: 'Reels',
      targetAudience: 'Escritores',
      description: 'Vídeo rápido de 45 segundos com gancho forte nos primeiros 3 segundos.',
      notes: 'Ótima retenção de público.',
      tags: ['editoras', 'carreira', 'reels'],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ref_3',
      title: 'Análise de Capa e Posicionamento Editorial',
      url: 'https://youtube.com',
      platform: 'YouTube',
      category: 'Design & Capas',
      format: 'Vídeo longo',
      targetAudience: 'Ilustradores',
      description: 'Estudo de caso detalhando tipografia e ilustração de capa para público infantojuvenil.',
      notes: 'Referência visual para ilustradores e autores.',
      tags: ['capa', 'ilustracao', 'design'],
      createdAt: now,
      updatedAt: now,
    },
  ];

  // Initial checkpoint form template
  const initialCheckpoint: CheckpointForm = {
    id: 'chk_1',
    title: 'Checkpoint Mensal de Evolução Literária',
    description: 'Instrumento de acompanhamento da mentoria literária para registrar teu progresso, pontos de atenção e metas do ciclo.',
    isPublished: true,
    questions: [
      {
        id: 'q1',
        label: 'Quantas páginas ou palavras você escreveu/produziu no último mês?',
        type: 'shortText',
        required: true,
        helpText: 'Ex.: 35 páginas, 8.500 palavras, 6 ilustrações finalizadas',
      },
      {
        id: 'q2',
        label: 'Em qual etapa do teu projeto você se encontra atualmente?',
        type: 'singleChoice',
        options: [
          'Estruturação de enredo / sinopse',
          'Primeiro rascunho em andamento',
          'Rascunho finalizado',
          'Revisão e leitura crítica',
          'Preparação de proposta para editora',
          'Ilustração e diagramação',
        ],
        required: true,
      },
      {
        id: 'q3',
        label: 'Qual foi o principal desafio ou ponto de travamento neste ciclo?',
        type: 'text',
        required: true,
        helpText: 'Descreva livremente bloqueios de escrita, coerência, tempo ou marketing.',
      },
      {
        id: 'q4',
        label: 'Como está o ritmo de postagens e presença no Instagram/Redes?',
        type: 'singleChoice',
        options: ['Constante (3x ou mais por semana)', 'Moderado (1 a 2x por semana)', 'Irregular', 'Pausado'],
        required: true,
      },
      {
        id: 'q5',
        label: 'Quais são as 2 principais metas para o próximo mês?',
        type: 'text',
        required: true,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  // Initial general notice
  const initialNotice: Notice = {
    id: 'ntc_1',
    title: 'Boas-vindas ao Portal Oficial do Plano Diretor',
    message: 'Sejam bem-vindos ao ambiente exclusivo da mentoria literária. Aqui você encontrará seu calendário editorial, materiais das aulas em grupo, registros de evolução, tarefas, devolutivas e a IA Editorial para alavancar seu projeto.',
    priority: 'Alta',
    targetUserIds: 'all',
    published: true,
    createdAt: now,
    authorName: 'Gisella Cassol',
  };

  // Initial welcome event
  const initialEvent: CalendarEvent = {
    id: 'evt_1',
    title: 'Aula Inaugural e Alinhamento Estratégico',
    description: 'Encontro geral de acolhimento e apresentação do ciclo de mentoria com Gisella Cassol e Milena Barlavento.',
    date: '2026-11-04',
    startTime: '19:30',
    endTime: '21:00',
    host: 'Gisella Cassol & Milena Barlavento',
    meetUrl: 'https://meet.google.com/pdr-gc-mentoria',
    targetUserIds: 'all',
    status: 'Confirmado',
    createdAt: now,
  };

  // Initial contract templates
  const initialContractTemplates: ContractTemplate[] = [
    {
      id: 'tmpl_1',
      title: 'Modelo de Autorização de Direitos e Imagem',
      description: 'Documento padrão para cessão e uso de ilustrações e textos em publicações coletivas ou antologias.',
      fileName: 'Modelo_Autorizacao_Direitos_GC.pdf',
      fileUrl: '/uploads/sample_contrato_direitos.pdf',
      updatedAt: now,
      createdAt: now,
    },
    {
      id: 'tmpl_2',
      title: 'Checklist de Contrato Editorial Tradicional',
      description: 'Guia de pontos cruciais a serem observados antes de assinar contrato com editoras comerciais.',
      fileName: 'Checklist_Contrato_Editorial.pdf',
      fileUrl: '/uploads/sample_checklist_editorial.pdf',
      updatedAt: now,
      createdAt: now,
    },
  ];

  return {
    users: initialAdmins,
    sessions: [],
    recoveryTokens: [],
    notices: [initialNotice],
    events: [initialEvent],
    courses: initialCourses,
    courseContents: [],
    brandManuals: [],
    editorialProposals: [],
    editorialCalendars: [],
    contentReferences: initialReferences,
    ideas: [],
    books: [],
    projects: [],
    devolutivas: [],
    checkpoints: [initialCheckpoint],
    checkpointSubmissions: [],
    appointments: [],
    tasks: [],
    goals: [],
    financialRecords: [],
    contractTemplates: initialContractTemplates,
    portfolioItems: [],
    professionalPhotos: [],
    aiSummaries: [],
  };
}

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Ensure all collections exist
        const initial = getInitialDatabase();
        return {
          ...initial,
          ...parsed,
          users: parsed.users || initial.users,
          sessions: parsed.sessions || [],
          recoveryTokens: parsed.recoveryTokens || [],
          notices: parsed.notices || initial.notices,
          events: parsed.events || initial.events,
          courses: parsed.courses || initial.courses,
          courseContents: parsed.courseContents || [],
          brandManuals: parsed.brandManuals || [],
          editorialProposals: parsed.editorialProposals || [],
          editorialCalendars: parsed.editorialCalendars || [],
          contentReferences: parsed.contentReferences || initial.contentReferences,
          ideas: parsed.ideas || [],
          books: parsed.books || [],
          projects: parsed.projects || [],
          devolutivas: parsed.devolutivas || [],
          checkpoints: parsed.checkpoints || initial.checkpoints,
          checkpointSubmissions: parsed.checkpointSubmissions || [],
          appointments: parsed.appointments || [],
          tasks: parsed.tasks || [],
          goals: parsed.goals || [],
          financialRecords: parsed.financialRecords || [],
          contractTemplates: parsed.contractTemplates || initial.contractTemplates,
          portfolioItems: parsed.portfolioItems || [],
          professionalPhotos: parsed.professionalPhotos || [],
          aiSummaries: parsed.aiSummaries || [],
        };
      }
    } catch (err) {
      console.error('Error loading database, initializing fresh database:', err);
    }
    const fresh = getInitialDatabase();
    this.saveDirect(fresh);
    return fresh;
  }

  private saveDirect(dataToSave: DatabaseSchema): void {
    const tempFile = `${DB_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(dataToSave, null, 2), 'utf-8');
    fs.renameSync(tempFile, DB_FILE);
  }

  public save(): void {
    this.saveDirect(this.data);
  }

  public get<K extends keyof DatabaseSchema>(key: K): DatabaseSchema[K] {
    return this.data[key];
  }

  public set<K extends keyof DatabaseSchema>(key: K, value: DatabaseSchema[K]): void {
    this.data[key] = value;
    this.save();
  }

  public update<K extends keyof DatabaseSchema>(
    key: K,
    updater: (current: DatabaseSchema[K]) => DatabaseSchema[K]
  ): DatabaseSchema[K] {
    this.data[key] = updater(this.data[key]);
    this.save();
    return this.data[key];
  }
}

export const db = new Database();
