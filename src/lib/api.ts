import type {
  UserPublicProfile,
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
} from '../types/index.ts';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('gc_pd_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Ocorreu um erro ao comunicar com o servidor.');
  }

  return data as T;
}

export const api = {
  // Auth
  login: (fullName: string, password: string) =>
    request<{ token: string; user: UserPublicProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ fullName, password }),
    }),

  register: (payload: { fullName: string; password: string; confirmPassword: string; recoveryEmail: string; inviteCode?: string; specialty?: string }) =>
    request<{ message: string; user: UserPublicProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: UserPublicProfile }>('/api/auth/me'),

  logout: () =>
    request<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    }),

  forgotPassword: (fullName: string, recoveryEmail?: string) =>
    request<{ message: string; recoveryToken?: string; requiresAdminReset?: boolean }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ fullName, recoveryEmail }),
    }),

  resetPassword: (payload: { token: string; newPassword: string; confirmNewPassword: string }) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin User Management
  getAdminUsers: () => request<UserPublicProfile[]>('/api/admin/users'),

  approveUser: (id: string) =>
    request<{ message: string; user: UserPublicProfile }>(`/api/admin/users/${id}/approve`, {
      method: 'POST',
    }),

  suspendUser: (id: string) =>
    request<{ message: string; user: UserPublicProfile }>(`/api/admin/users/${id}/suspend`, {
      method: 'POST',
    }),

  reactivateUser: (id: string) =>
    request<{ message: string; user: UserPublicProfile }>(`/api/admin/users/${id}/reactivate`, {
      method: 'POST',
    }),

  adminResetPassword: (id: string, newPassword: string) =>
    request<{ message: string }>(`/api/admin/users/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),

  getMentee360: (id: string) =>
    request<{
      user: UserPublicProfile;
      devolutivas: Devolutiva[];
      checkpoints: CheckpointSubmission[];
      editorialCalendars: EditorialPost[];
      ideas: IdeaItem[];
      books: PublishedBook[];
      projects: PublicationProject[];
      tasks: TaskItem[];
      goals: GoalItem[];
      appointments: Appointment[];
      brandManual?: BrandManual;
      financial?: FinancialRecord;
      aiSummary?: MenteeAISummary;
    }>(`/api/admin/mentee-360/${id}`),

  generateMenteeSummary: (id: string) =>
    request<MenteeAISummary>(`/api/ai/mentee-summary/${id}`, {
      method: 'POST',
    }),

  // File Upload
  uploadFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem('gc_pd_token');
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Falha ao enviar arquivo');
    return data as { url: string; filename: string; size: number };
  },

  // Notices
  getNotices: () => request<Notice[]>('/api/notices'),
  createNotice: (data: Partial<Notice>) =>
    request<Notice>('/api/notices', { method: 'POST', body: JSON.stringify(data) }),
  updateNotice: (id: string, data: Partial<Notice>) =>
    request<{ message: string }>(`/api/notices/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNotice: (id: string) =>
    request<{ message: string }>(`/api/notices/${id}`, { method: 'DELETE' }),

  // Events
  getEvents: () => request<CalendarEvent[]>('/api/events'),
  createEvent: (data: Partial<CalendarEvent>) =>
    request<CalendarEvent>('/api/events', { method: 'POST', body: JSON.stringify(data) }),
  updateEvent: (id: string, data: Partial<CalendarEvent>) =>
    request<{ message: string }>(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEvent: (id: string) =>
    request<{ message: string }>(`/api/events/${id}`, { method: 'DELETE' }),

  // Courses (Aulas em Grupo)
  getCourses: () => request<Course[]>('/api/courses'),
  createCourse: (data: Partial<Course>) =>
    request<Course>('/api/courses', { method: 'POST', body: JSON.stringify(data) }),
  updateCourse: (id: string, data: Partial<Course>) =>
    request<{ message: string }>(`/api/courses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCourse: (id: string) =>
    request<{ message: string }>(`/api/courses/${id}`, { method: 'DELETE' }),

  getCourseContents: (courseId: string) =>
    request<CourseContent[]>(`/api/courses/${courseId}/contents`),
  createCourseContent: (courseId: string, data: Partial<CourseContent>) =>
    request<CourseContent>(`/api/courses/${courseId}/contents`, { method: 'POST', body: JSON.stringify(data) }),
  updateCourseContent: (id: string, data: Partial<CourseContent>) =>
    request<{ message: string }>(`/api/course-contents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCourseContent: (id: string) =>
    request<{ message: string }>(`/api/course-contents/${id}`, { method: 'DELETE' }),

  // Marketing
  getBrandManual: (userId?: string) =>
    request<BrandManual | null>(userId ? `/api/brand-manuals?userId=${userId}` : '/api/brand-manuals'),
  saveBrandManual: (data: Partial<BrandManual>) =>
    request<{ message: string; manual: BrandManual }>('/api/brand-manuals', { method: 'POST', body: JSON.stringify(data) }),

  getEditorialProposals: () => request<EditorialProposal[]>('/api/editorial-proposals'),
  createEditorialProposal: (data: Partial<EditorialProposal>) =>
    request<EditorialProposal>('/api/editorial-proposals', { method: 'POST', body: JSON.stringify(data) }),
  updateEditorialProposal: (id: string, data: Partial<EditorialProposal>) =>
    request<{ message: string; proposal: EditorialProposal }>(`/api/editorial-proposals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEditorialProposal: (id: string) =>
    request<{ message: string }>(`/api/editorial-proposals/${id}`, { method: 'DELETE' }),
  importEditorialProposal: (id: string) =>
    request<{ message: string; post: EditorialPost }>(`/api/editorial-proposals/${id}/import`, { method: 'POST' }),

  getEditorialCalendars: (userId?: string) =>
    request<EditorialPost[]>(userId ? `/api/editorial-calendars?userId=${userId}` : '/api/editorial-calendars'),
  createEditorialPost: (data: Partial<EditorialPost>) =>
    request<EditorialPost>('/api/editorial-calendars', { method: 'POST', body: JSON.stringify(data) }),
  updateEditorialPost: (id: string, data: Partial<EditorialPost>) =>
    request<{ message: string }>(`/api/editorial-calendars/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEditorialPost: (id: string) =>
    request<{ message: string }>(`/api/editorial-calendars/${id}`, { method: 'DELETE' }),

  getContentReferences: () => request<ContentReference[]>('/api/content-references'),
  createContentReference: (data: Partial<ContentReference>) =>
    request<ContentReference>('/api/content-references', { method: 'POST', body: JSON.stringify(data) }),
  updateContentReference: (id: string, data: Partial<ContentReference>) =>
    request<{ message: string; reference: ContentReference }>(`/api/content-references/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteContentReference: (id: string) =>
    request<{ message: string }>(`/api/content-references/${id}`, { method: 'DELETE' }),

  getIdeas: (userId?: string) =>
    request<IdeaItem[]>(userId ? `/api/ideas?userId=${userId}` : '/api/ideas'),
  createIdea: (data: Partial<IdeaItem>) =>
    request<IdeaItem>('/api/ideas', { method: 'POST', body: JSON.stringify(data) }),
  updateIdea: (id: string, data: Partial<IdeaItem>) =>
    request<{ message: string }>(`/api/ideas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteIdea: (id: string) =>
    request<{ message: string }>(`/api/ideas/${id}`, { method: 'DELETE' }),

  callEditorialAI: (payload: {
    action: string;
    ideaText?: string;
    theme?: string;
    format?: string;
    strategicGoal?: string;
    includeBrandManual?: boolean;
  }) =>
    request<{ result: string; model: string }>('/api/ai/editorial-assist', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Writing
  getBooks: (userId?: string) =>
    request<PublishedBook[]>(userId ? `/api/books?userId=${userId}` : '/api/books'),
  createBook: (data: Partial<PublishedBook>) =>
    request<PublishedBook>('/api/books', { method: 'POST', body: JSON.stringify(data) }),
  updateBook: (id: string, data: Partial<PublishedBook>) =>
    request<{ message: string }>(`/api/books/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBook: (id: string) =>
    request<{ message: string }>(`/api/books/${id}`, { method: 'DELETE' }),

  getProjects: (userId?: string) =>
    request<PublicationProject[]>(userId ? `/api/projects?userId=${userId}` : '/api/projects'),
  createProject: (data: Partial<PublicationProject>) =>
    request<PublicationProject>('/api/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id: string, data: Partial<PublicationProject>) =>
    request<{ message: string }>(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProject: (id: string) =>
    request<{ message: string }>(`/api/projects/${id}`, { method: 'DELETE' }),

  // Mentorship
  getDevolutivas: (userId?: string) =>
    request<Devolutiva[]>(userId ? `/api/devolutivas?userId=${userId}` : '/api/devolutivas'),
  createDevolutiva: (data: Partial<Devolutiva>) =>
    request<Devolutiva>('/api/devolutivas', { method: 'POST', body: JSON.stringify(data) }),
  updateDevolutiva: (id: string, data: Partial<Devolutiva>) =>
    request<{ message: string }>(`/api/devolutivas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDevolutiva: (id: string) =>
    request<{ message: string }>(`/api/devolutivas/${id}`, { method: 'DELETE' }),

  getCheckpoints: () => request<CheckpointForm[]>('/api/checkpoints'),
  createCheckpoint: (data: Partial<CheckpointForm>) =>
    request<CheckpointForm>('/api/checkpoints', { method: 'POST', body: JSON.stringify(data) }),
  getCheckpointSubmissions: (params?: { userId?: string; checkpointId?: string }) => {
    const q = new URLSearchParams();
    if (params?.userId) q.set('userId', params.userId);
    if (params?.checkpointId) q.set('checkpointId', params.checkpointId);
    return request<CheckpointSubmission[]>(`/api/checkpoint-submissions?${q.toString()}`);
  },
  submitCheckpoint: (data: { checkpointId: string; answers: Record<string, any>; status?: string }) =>
    request<CheckpointSubmission>('/api/checkpoint-submissions', { method: 'POST', body: JSON.stringify(data) }),

  getAppointments: (userId?: string) =>
    request<Appointment[]>(userId ? `/api/appointments?userId=${userId}` : '/api/appointments'),
  createAppointment: (data: Partial<Appointment>) =>
    request<Appointment>('/api/appointments', { method: 'POST', body: JSON.stringify(data) }),
  updateAppointment: (id: string, data: Partial<Appointment>) =>
    request<{ message: string }>(`/api/appointments/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  getTasks: (userId?: string) =>
    request<TaskItem[]>(userId ? `/api/tasks?userId=${userId}` : '/api/tasks'),
  createTask: (data: Partial<TaskItem>) =>
    request<TaskItem>('/api/tasks', { method: 'POST', body: JSON.stringify(data) }),
  updateTask: (id: string, data: Partial<TaskItem>) =>
    request<{ message: string }>(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTask: (id: string) =>
    request<{ message: string }>(`/api/tasks/${id}`, { method: 'DELETE' }),

  getGoals: (userId?: string) =>
    request<GoalItem[]>(userId ? `/api/goals?userId=${userId}` : '/api/goals'),
  createGoal: (data: Partial<GoalItem>) =>
    request<GoalItem>('/api/goals', { method: 'POST', body: JSON.stringify(data) }),
  updateGoal: (id: string, data: Partial<GoalItem>) =>
    request<{ message: string }>(`/api/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Management (Gestao)
  getContractTemplates: () => request<ContractTemplate[]>('/api/contract-templates'),
  createContractTemplate: (data: Partial<ContractTemplate>) =>
    request<ContractTemplate>('/api/contract-templates', { method: 'POST', body: JSON.stringify(data) }),
  deleteContractTemplate: (id: string) =>
    request<{ message: string }>(`/api/contract-templates/${id}`, { method: 'DELETE' }),

  getProfessionalPhotos: (userId?: string) =>
    request<ProfessionalPhoto[]>(userId ? `/api/professional-photos?userId=${userId}` : '/api/professional-photos'),
  createProfessionalPhoto: (data: Partial<ProfessionalPhoto>) =>
    request<ProfessionalPhoto>('/api/professional-photos', { method: 'POST', body: JSON.stringify(data) }),
  deleteProfessionalPhoto: (id: string) =>
    request<{ message: string }>(`/api/professional-photos/${id}`, { method: 'DELETE' }),

  getPortfolio: (userId?: string) =>
    request<PortfolioItem[]>(userId ? `/api/portfolio?userId=${userId}` : '/api/portfolio'),
  createPortfolio: (data: Partial<PortfolioItem>) =>
    request<PortfolioItem>('/api/portfolio', { method: 'POST', body: JSON.stringify(data) }),
  deletePortfolio: (id: string) =>
    request<{ message: string }>(`/api/portfolio/${id}`, { method: 'DELETE' }),

  // Financial
  getFinancial: (userId?: string) =>
    request<FinancialRecord | FinancialRecord[] | null>(userId ? `/api/financial?userId=${userId}` : '/api/financial'),
  saveFinancial: (data: Partial<FinancialRecord>) =>
    request<{ message: string; record: FinancialRecord }>('/api/financial', { method: 'POST', body: JSON.stringify(data) }),
};
