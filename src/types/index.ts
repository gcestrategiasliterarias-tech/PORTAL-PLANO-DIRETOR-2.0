export type UserRole = 'admin' | 'mentee';
export type UserStatus = 'pending' | 'approved' | 'suspended';

export interface User {
  id: string;
  fullName: string;
  normalizedName: string;
  role: UserRole;
  status: UserStatus;
  recoveryEmail?: string;
  inviteCode?: string;
  avatarUrl?: string;
  bio?: string;
  phone?: string;
  specialty?: 'Escritor(a)' | 'Ilustrador(a)' | 'Escritor(a) e Ilustrador(a)' | 'Equipe';
  createdAt: string;
  approvedAt?: string;
}

export interface UserPublicProfile {
  id: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  recoveryEmail?: string;
  avatarUrl?: string;
  bio?: string;
  phone?: string;
  specialty?: string;
  createdAt: string;
}

export interface Notice {
  id: string;
  title: string;
  message: string;
  priority: 'Baixa' | 'Média' | 'Alta' | 'Urgente';
  targetUserIds: string[] | 'all';
  attachments?: { name: string; url: string; size?: string }[];
  published: boolean;
  createdAt: string;
  authorName: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  host: string;
  meetUrl?: string;
  courseId?: string;
  targetUserIds: string[] | 'all';
  status: 'Confirmado' | 'Pendente' | 'Cancelado' | 'Realizado';
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  icon?: string;
  order: number;
  published: boolean;
  isArchived: boolean;
  createdAt: string;
}

export interface CourseAttachment {
  name: string;
  url: string;
  type?: string;
  size?: string;
}

export interface CourseExternalLink {
  title: string;
  url: string;
}

export interface CourseContent {
  id: string;
  courseId: string;
  title: string;
  description: string;
  contentType?: string;
  textContent?: string;
  videoUrl?: string;
  attachments?: CourseAttachment[];
  activityPrompt?: string;
  activityDeadline?: string;
  externalLinks?: CourseExternalLink[];
  liveInstructions?: string;
  contentUrl?: string; // Legacy support
  targetUserIds: string[] | 'all';
  published: boolean;
  order: number;
  createdAt: string;
}

export interface BrandManual {
  id: string;
  userId: string;
  title: string;
  description: string;
  fileUrl?: string;
  fileType?: string;
  externalUrl?: string;
  updatedAt: string;
  createdAt: string;
}

export type FunnelStage = 'TOFU' | 'MOFU' | 'BOFU';
export type ReferenceAudience = 'Escritores' | 'Ilustradores' | 'Ambos';

export interface EditorialProposal {
  id: string;
  title: string;
  bigIdea: string;
  suggestedDate: string; // YYYY-MM-DD
  theme?: string;
  format: string; // Reels, Carrossel, Imagem estática, Stories, etc.
  funnelStage: FunnelStage;
  strategicGoal?: string;
  guidelines?: string;
  externalRefUrl?: string; // Link Instagram
  referenceId?: string;
  notes?: string;
  status: 'Sugerido' | 'Planejado' | 'Arquivado';
  targetUserIds: string[] | 'all';
  createdAt: string;
  updatedAt: string;
}

export type EditorialStatus = 'Ideia' | 'Planejado' | 'Em produção' | 'Publicado' | 'Cancelado';

export interface EditorialPost {
  id: string;
  userId: string;
  title: string;
  plannedDate: string;
  format: string;
  theme: string;
  goal: string;
  status: EditorialStatus;
  scriptOrCaption?: string;
  referenceLinks?: string;
  notes?: string;
  publishedDate?: string;
  fromProposalId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContentReference {
  id: string;
  title?: string;
  url: string;
  platform?: string;
  category?: string;
  format: string;
  targetAudience: ReferenceAudience;
  description?: string;
  notes?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface IdeaItem {
  id: string;
  userId: string;
  text: string;
  tags: string[];
  notes?: string;
  status: 'ativa' | 'arquivada';
  createdAt: string;
  updatedAt: string;
}

export interface PublishedBook {
  id: string;
  userId: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  synopsis: string;
  publicationYear: string;
  publisher: string;
  isbn?: string;
  genre: string;
  buyLinks?: string;
  notes?: string;
  galleryUrls?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicationProject {
  id: string;
  userId: string;
  provisionalTitle: string;
  description: string;
  currentStage: string; // e.g. "Primeiro rascunho", "Revisão", "Leitura crítica", "Envio para editoras"
  estimatedConclusion: string;
  estimatedSubmission: string;
  estimatedPublication: string;
  notes?: string;
  nextPlannedAction: string;
  createdAt: string;
  updatedAt: string;
}

export interface Devolutiva {
  id: string;
  userId: string;
  sessionDate: string;
  title: string;
  mainText: string;
  pointsOfAttention: string;
  recommendations: string;
  nextSteps: string;
  attachments?: { name: string; url: string }[];
  internalNotes?: string; // Somente visível para a equipe!
  isPublishedToMentee: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CheckpointQuestion {
  id: string;
  label: string;
  type: 'text' | 'shortText' | 'singleChoice' | 'multipleChoice' | 'date' | 'number';
  options?: string[];
  required: boolean;
  helpText?: string;
}

export interface CheckpointForm {
  id: string;
  title: string;
  description: string;
  questions: CheckpointQuestion[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CheckpointSubmission {
  id: string;
  checkpointId: string;
  userId: string;
  answers: Record<string, any>;
  status: 'draft' | 'submitted';
  internalFeedback?: string; // feedback da equipe
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  userId: string;
  userName?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMinutes: number;
  meetUrl?: string;
  status: 'Solicitado' | 'Confirmado' | 'Reagendado' | 'Cancelado' | 'Realizado';
  notes?: string;
  requestedBy: 'mentee' | 'team';
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  dueDate: string;
  priority: 'Baixa' | 'Média' | 'Alta';
  status: 'Pendente' | 'Em andamento' | 'Concluída' | 'Cancelada';
  assignedBy: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalUpdate {
  date: string;
  note: string;
  progress: number;
}

export interface GoalItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  period: 'Mensal' | 'Longo Prazo';
  deadline: string;
  progressPercent: number;
  status: 'Em andamento' | 'Alcançada' | 'Pausada';
  notes?: string;
  updateNote?: string;
  updatesHistory: GoalUpdate[];
  createdAt: string;
  updatedAt: string;
}

export interface FinancialInstallment {
  installmentNumber: number;
  amount: number;
  dueDate: string;
  paymentDate?: string;
  status: 'pago' | 'pendente';
}

export interface FinancialRecord {
  id: string;
  userId: string;
  contractValue: number;
  contractConditions: string;
  installmentsCount: number;
  installmentValue: number;
  dueDates: string[];
  installments: FinancialInstallment[];
  status: 'Em dia' | 'Pendente' | 'Concluído';
  administrativeNotes: string;
  isVisibleToMentee: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContractTemplate {
  id: string;
  title: string;
  description: string;
  fileUrl: string;
  fileName: string;
  updatedAt: string;
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  mediaUrl?: string;
  linkUrl?: string;
  category: string;
  createdAt: string;
}

export interface ProfessionalPhoto {
  id: string;
  userId: string | 'all';
  title: string;
  description?: string;
  photoUrl: string;
  createdAt: string;
}

export interface MenteeAISummary {
  id: string;
  userId: string;
  generatedAt: string;
  summaryText: string;
  objectives: string;
  ongoingProjects: string;
  activeGoals: string;
  pendingTasks: string;
  advances: string;
  upcomingEvents: string;
  pointsOfAttention: string;
  suggestedNextActions: string;
}
