import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { UserPublicProfile, MenteeAISummary, Devolutiva, TaskItem, GoalItem, Appointment } from '../types/index.ts';
import {
  Users,
  UserCheck,
  Calendar,
  Sparkles,
  Search,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  KeyRound,
  FileText,
  Briefcase,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Clock,
  ChevronRight,
  FolderOpen,
  Plus,
  Trash2,
  Video,
  ExternalLink,
  Lock,
  ArrowLeft,
  CheckSquare,
  Target,
} from 'lucide-react';

interface AdminDashboardProps {
  initialView?: 'overview' | 'mentees' | 'approvals';
  onNavigate?: (tab: any) => void;
}

export function AdminDashboard({ initialView = 'overview', onNavigate }: AdminDashboardProps) {
  const { user } = useAuth();

  const [activeAdminView, setActiveAdminView] = useState<'overview' | 'mentees' | 'approvals'>(initialView);

  useEffect(() => {
    setActiveAdminView(initialView);
  }, [initialView]);

  const [usersList, setUsersList] = useState<UserPublicProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selected mentee for 360 individual view
  const [selectedMenteeId, setSelectedMenteeId] = useState<string | null>(null);
  const [mentee360Data, setMentee360Data] = useState<any | null>(null);
  const [mentee360Tab, setMentee360Tab] = useState<
    'resumo_ia' | 'devolutivas' | 'tarefas' | 'metas' | 'agendamentos' | 'checkpoints' | 'projetos_livros' | 'materiais'
  >('resumo_ia');

  // AI Summary generation state
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // Modals for creating records directly linked to mentee in 360 view
  const [showDevolutivaModal, setShowDevolutivaModal] = useState(false);
  const [devTitle, setDevTitle] = useState('');
  const [devSessionDate, setDevSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [devMainText, setDevMainText] = useState('');
  const [devPointsOfAttention, setDevPointsOfAttention] = useState('');
  const [devRecommendations, setDevRecommendations] = useState('');
  const [devNextSteps, setDevNextSteps] = useState('');
  const [devInternalNotes, setDevInternalNotes] = useState('');
  const [devIsPublished, setDevIsPublished] = useState(true);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<'Baixa' | 'Média' | 'Alta'>('Média');

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalPeriod, setGoalPeriod] = useState<'Mensal' | 'Longo Prazo'>('Mensal');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalProgress, setGoalProgress] = useState(0);

  const [showApptModal, setShowApptModal] = useState(false);
  const [apptDate, setApptDate] = useState(new Date().toISOString().split('T')[0]);
  const [apptTime, setApptTime] = useState('14:00');
  const [apptDuration, setApptDuration] = useState(60);
  const [apptMeetUrl, setApptMeetUrl] = useState('');
  const [apptNotes, setApptNotes] = useState('');

  // Password reset prompt
  const [showResetPassModal, setShowResetPassModal] = useState(false);
  const [resetTargetUser, setResetTargetUser] = useState<UserPublicProfile | null>(null);
  const [newAdminSetPass, setNewAdminSetPass] = useState('');

  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const loadUsers = async () => {
    try {
      const users = await api.getAdminUsers();
      setUsersList(users);
    } catch (err) {
      console.error('Erro ao listar usuários:', err);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const load360 = async (menteeId: string) => {
    try {
      const data = await api.getMentee360(menteeId);
      setMentee360Data(data);
    } catch (err) {
      console.error('Erro ao carregar dados 360 do mentorado:', err);
    }
  };

  useEffect(() => {
    if (!selectedMenteeId) return;
    load360(selectedMenteeId);
  }, [selectedMenteeId]);

  // Approve User
  const handleApprove = async (id: string) => {
    try {
      const res = await api.approveUser(id);
      showFeedback(res.message);
      await loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Suspend User
  const handleSuspend = async (id: string) => {
    if (!confirm('Deseja suspender o acesso desta conta?')) return;
    try {
      const res = await api.suspendUser(id);
      showFeedback(res.message);
      await loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Reactivate User
  const handleReactivate = async (id: string) => {
    try {
      const res = await api.reactivateUser(id);
      showFeedback(res.message);
      await loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Admin Reset Password
  const handleAdminResetPassword = async () => {
    if (!resetTargetUser || !newAdminSetPass) return;
    try {
      const res = await api.adminResetPassword(resetTargetUser.id, newAdminSetPass);
      showFeedback(res.message);
      setShowResetPassModal(false);
      setNewAdminSetPass('');
      setResetTargetUser(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Generate AI Summary
  const handleGenerateSummary = async () => {
    if (!selectedMenteeId) return;
    setIsGeneratingSummary(true);
    try {
      const res = await api.generateMenteeSummary(selectedMenteeId);
      setMentee360Data((prev: any) => ({ ...prev, aiSummary: res }));
      showFeedback('Resumo do mentorado sintetizado com sucesso via Gemini!');
    } catch (err: any) {
      alert(err.message || 'Erro ao gerar resumo analítico com IA.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Create Devolutiva for mentee
  const handleCreateDevolutiva = async () => {
    if (!selectedMenteeId || !devTitle.trim() || !devSessionDate) {
      alert('Informe a data da sessão e o título da devolutiva.');
      return;
    }
    try {
      await api.createDevolutiva({
        userId: selectedMenteeId,
        sessionDate: devSessionDate,
        title: devTitle.trim(),
        mainText: devMainText.trim(),
        pointsOfAttention: devPointsOfAttention.trim(),
        recommendations: devRecommendations.trim(),
        nextSteps: devNextSteps.trim(),
        internalNotes: devInternalNotes.trim() || undefined,
        isPublishedToMentee: devIsPublished,
      });
      showFeedback('Devolutiva registrada para o mentorado com sucesso!');
      setShowDevolutivaModal(false);
      setDevTitle('');
      setDevMainText('');
      setDevPointsOfAttention('');
      setDevRecommendations('');
      setDevNextSteps('');
      setDevInternalNotes('');
      await load360(selectedMenteeId);
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar devolutiva.');
    }
  };

  // Create Task for mentee
  const handleCreateTask = async () => {
    if (!selectedMenteeId || !taskTitle.trim() || !taskDueDate) {
      alert('Informe o título e o prazo da tarefa.');
      return;
    }
    try {
      await api.createTask({
        userId: selectedMenteeId,
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        dueDate: taskDueDate,
        priority: taskPriority,
        status: 'Pendente',
      });
      showFeedback('Tarefa vinculada ao mentorado com sucesso!');
      setShowTaskModal(false);
      setTaskTitle('');
      setTaskDesc('');
      setTaskDueDate('');
      await load360(selectedMenteeId);
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar tarefa.');
    }
  };

  // Create Goal for mentee
  const handleCreateGoal = async () => {
    if (!selectedMenteeId || !goalTitle.trim() || !goalDeadline) {
      alert('Informe o título e o prazo da meta.');
      return;
    }
    try {
      await api.createGoal({
        userId: selectedMenteeId,
        title: goalTitle.trim(),
        description: goalDesc.trim(),
        period: goalPeriod,
        deadline: goalDeadline,
        progressPercent: Number(goalProgress),
        status: 'Em andamento',
      });
      showFeedback('Meta cadastrada para o mentorado com sucesso!');
      setShowGoalModal(false);
      setGoalTitle('');
      setGoalDesc('');
      setGoalDeadline('');
      setGoalProgress(0);
      await load360(selectedMenteeId);
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar meta.');
    }
  };

  // Create Appointment for mentee
  const handleCreateAppointment = async () => {
    if (!selectedMenteeId || !apptDate || !apptTime) {
      alert('Informe a data e o horário do agendamento.');
      return;
    }
    try {
      await api.createAppointment({
        userId: selectedMenteeId,
        date: apptDate,
        time: apptTime,
        durationMinutes: Number(apptDuration),
        meetUrl: apptMeetUrl.trim() || undefined,
        notes: apptNotes.trim() || undefined,
      });
      showFeedback('Mentoria agendada para o mentorado com sucesso!');
      setShowApptModal(false);
      setApptMeetUrl('');
      setApptNotes('');
      await load360(selectedMenteeId);
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar agendamento.');
    }
  };

  // Filters & Counts
  const pendingUsers = usersList.filter((u) => u.status === 'pending');
  const menteesOnly = usersList.filter((u) => u.role === 'mentee');
  const activeMentees = menteesOnly.filter((u) => u.status === 'approved');

  const filteredMentees = menteesOnly.filter((u) => {
    const matchesSearch =
      u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.recoveryEmail && u.recoveryEmail.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Admin Top Banner - Requirement 6: NO BUTTONS next to title */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 sm:p-8">
        <span className="text-xs font-semibold text-[#1e3f53]/70 uppercase tracking-widest block mb-1">
          Painel da Equipe · Plano Diretor
        </span>
        <h1 className="text-2xl font-bold text-[#1e3f53]">
          Coordenação Pedagógica & Editorial
        </h1>
        <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl leading-relaxed">
          Acompanhamento integral dos escritores e ilustradores mentorados, moderação de cadastros, gestão de devolutivas e registros individuais 360°.
        </p>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. VISÃO GERAL (MÉTRICAS REAIS) */}
      {/* ======================================================== */}
      {activeAdminView === 'overview' && !selectedMenteeId && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-1">
              <span className="text-xs text-[#1e3f53]/70 font-semibold block uppercase tracking-wider">
                Mentorados Ativos
              </span>
              <div className="text-2xl font-bold text-[#1e3f53]">{activeMentees.length}</div>
              <p className="text-[11px] text-[#1e3f53]/60">Com acesso liberado ao portal</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-1">
              <span className="text-xs text-[#1e3f53]/70 font-semibold block uppercase tracking-wider">
                Aprovações Pendentes
              </span>
              <div className="text-2xl font-bold text-amber-600">{pendingUsers.length}</div>
              <p className="text-[11px] text-[#1e3f53]/60">Aguardando moderação da equipe</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-1">
              <span className="text-xs text-[#1e3f53]/70 font-semibold block uppercase tracking-wider">
                Total de Contas
              </span>
              <div className="text-2xl font-bold text-[#1e3f53]">{menteesOnly.length}</div>
              <p className="text-[11px] text-[#1e3f53]/60">Cadastradas no sistema</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-1">
              <span className="text-xs text-[#1e3f53]/70 font-semibold block uppercase tracking-wider">
                Segurança & LGPD
              </span>
              <div className="text-sm font-bold text-emerald-700 flex items-center gap-1.5 mt-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Auditoria Ativa</span>
              </div>
              <p className="text-[11px] text-[#1e3f53]/60">Sessões e senhas criptografadas</p>
            </div>
          </div>

          {/* Quick Mentee Shortcut List */}
          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1e3f53]">Mentorados do Programa</h2>
              <button
                onClick={() => setActiveAdminView('mentees')}
                className="text-xs font-semibold text-[#1e3f53] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Ver todos os mentorados</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeMentees.slice(0, 6).map((m) => (
                <div
                  key={m.id}
                  onClick={() => setSelectedMenteeId(m.id)}
                  className="p-3.5 bg-[#f1f1f1]/50 hover:bg-[#1e3f53]/5 border border-[#1e3f53]/15 rounded-xl cursor-pointer transition-colors flex items-center justify-between"
                >
                  <div>
                    <h3 className="text-xs font-bold text-[#1e3f53]">{m.fullName}</h3>
                    <p className="text-[11px] text-[#1e3f53]/70">{m.specialty || 'Mentorado(a)'}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#1e3f53]/50" />
                </div>
              ))}
            </div>
          </div>

          {/* Preserved Pedagogical & Strategic Modules */}
          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#1e3f53]">Módulos Pedagógicos & Estratégicos</h2>
              <p className="text-xs text-[#1e3f53]/70">Acesso rápido aos recursos avançados da coordenação</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate?.('admin_classes')}
                className="p-4 bg-[#f1f1f1]/50 hover:bg-[#1e3f53]/5 border border-[#1e3f53]/15 rounded-xl text-left transition-colors cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors mb-2.5">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-[#1e3f53]">Calendário de Aulas</div>
                <div className="text-[11px] text-[#1e3f53]/70 mt-0.5">Encontros coletivos, oficinas e horários</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate?.('admin_content')}
                className="p-4 bg-[#f1f1f1]/50 hover:bg-[#1e3f53]/5 border border-[#1e3f53]/15 rounded-xl text-left transition-colors cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors mb-2.5">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-[#1e3f53]">Matérias & Conteúdos</div>
                <div className="text-[11px] text-[#1e3f53]/70 mt-0.5">Gerenciador didático e pedagógico</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate?.('admin_proposals')}
                className="p-4 bg-[#f1f1f1]/50 hover:bg-[#1e3f53]/5 border border-[#1e3f53]/15 rounded-xl text-left transition-colors cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors mb-2.5">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-[#1e3f53]">Proposta Editorial</div>
                <div className="text-[11px] text-[#1e3f53]/70 mt-0.5">Grade mensal de sugestões estratégicas</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate?.('admin_references')}
                className="p-4 bg-[#f1f1f1]/50 hover:bg-[#1e3f53]/5 border border-[#1e3f53]/15 rounded-xl text-left transition-colors cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors mb-2.5">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-[#1e3f53]">Base de Referências</div>
                <div className="text-[11px] text-[#1e3f53]/70 mt-0.5">Banco de referências e inspirações</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. ABA MENTORADOS & PÁGINA INDIVIDUAL 360° (REQUIREMENT 7) */}
      {/* ======================================================== */}
      {(activeAdminView === 'mentees' || selectedMenteeId) && (
        <div className="space-y-6">
          {selectedMenteeId ? (
            /* ======================================================== */
            /* PÁGINA INDIVIDUAL 360° DO MENTORADO                    */
            /* ======================================================== */
            <div className="space-y-6">
              {/* Back to Mentees List */}
              <button
                onClick={() => {
                  setSelectedMenteeId(null);
                  setMentee360Data(null);
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#f1f1f1] border border-[#1e3f53]/15 text-[#1e3f53] text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar para Lista de Mentorados</span>
              </button>

              {/* Mentee Profile Header */}
              {mentee360Data && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-[#1e3f53] text-white flex items-center justify-center font-bold text-xl shadow-xs">
                      {mentee360Data.user.fullName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-bold text-[#1e3f53]">
                          {mentee360Data.user.fullName}
                        </h2>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            mentee360Data.user.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-red-50 text-red-800 border border-red-200'
                          }`}
                        >
                          {mentee360Data.user.status === 'approved' ? 'Ativo' : mentee360Data.user.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#1e3f53]/70 mt-0.5">
                        {mentee360Data.user.specialty || 'Mentorado(a)'} · Cadastrado em{' '}
                        {mentee360Data.user.createdAt.split('T')[0].split('-').reverse().join('/')}
                      </p>
                      {mentee360Data.user.recoveryEmail && (
                        <p className="text-xs text-[#1e3f53]/60 mt-0.5">
                          E-mail de contato: {mentee360Data.user.recoveryEmail}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleGenerateSummary}
                      disabled={isGeneratingSummary}
                      className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isGeneratingSummary ? 'Gerando...' : 'Atualizar Resumo IA'}</span>
                    </button>

                    <button
                      onClick={() => {
                        setResetTargetUser(mentee360Data.user);
                        setShowResetPassModal(true);
                      }}
                      className="px-3 py-2 border border-[#1e3f53]/20 hover:bg-[#1e3f53]/5 text-[#1e3f53] text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Redefinir Senha</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 360° Sub-tabs - Zero financeiro! */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#1e3f53]/15 overflow-x-auto scrollbar-none">
                <button
                  onClick={() => setMentee360Tab('resumo_ia')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'resumo_ia' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Resumo Geral (360° & IA)
                </button>
                <button
                  onClick={() => setMentee360Tab('devolutivas')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'devolutivas' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Devolutivas ({mentee360Data?.devolutivas?.length || 0})
                </button>
                <button
                  onClick={() => setMentee360Tab('tarefas')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'tarefas' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Tarefas ({mentee360Data?.tasks?.length || 0})
                </button>
                <button
                  onClick={() => setMentee360Tab('metas')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'metas' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Metas ({mentee360Data?.goals?.length || 0})
                </button>
                <button
                  onClick={() => setMentee360Tab('agendamentos')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'agendamentos' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Agendamentos ({mentee360Data?.appointments?.length || 0})
                </button>
                <button
                  onClick={() => setMentee360Tab('checkpoints')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'checkpoints' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Checkpoints ({mentee360Data?.checkpoints?.length || 0})
                </button>
                <button
                  onClick={() => setMentee360Tab('projetos_livros')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'projetos_livros' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Livros & Projetos ({((mentee360Data?.books?.length || 0) + (mentee360Data?.projects?.length || 0))})
                </button>
                <button
                  onClick={() => setMentee360Tab('materiais')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                    mentee360Tab === 'materiais' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                  }`}
                >
                  Materiais do Mentorado
                </button>
              </div>

              {/* Sub-tab: RESUMO IA */}
              {mentee360Tab === 'resumo_ia' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#1e3f53]" />
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                        Síntese Geral com Inteligência Artificial
                      </h3>
                    </div>
                    {mentee360Data?.aiSummary && (
                      <span className="text-[11px] font-mono text-[#1e3f53]/60">
                        Gerado em: {mentee360Data.aiSummary.generatedAt.replace('T', ' ').slice(0, 16)}
                      </span>
                    )}
                  </div>

                  {mentee360Data?.aiSummary ? (
                    <div className="space-y-4 text-xs text-[#1e3f53]">
                      <div className="bg-[#f1f1f1]/70 p-4 rounded-xl border border-[#1e3f53]/15 leading-relaxed">
                        <span className="font-bold block mb-1">Síntese Geral do Acompanhamento:</span>
                        <p>{mentee360Data.aiSummary.summaryText}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-white rounded-xl border border-[#1e3f53]/15 space-y-1">
                          <span className="font-bold text-[11px] uppercase tracking-wider block">
                            Projetos Literários em Andamento
                          </span>
                          <p className="leading-relaxed">{mentee360Data.aiSummary.ongoingProjects}</p>
                        </div>
                        <div className="p-4 bg-white rounded-xl border border-[#1e3f53]/15 space-y-1">
                          <span className="font-bold text-[11px] uppercase tracking-wider block">
                            Status das Metas
                          </span>
                          <p className="leading-relaxed">{mentee360Data.aiSummary.activeGoals}</p>
                        </div>
                        <div className="p-4 bg-white rounded-xl border border-[#1e3f53]/15 space-y-1">
                          <span className="font-bold text-[11px] uppercase tracking-wider block">
                            Tarefas Pendentes
                          </span>
                          <p className="leading-relaxed">{mentee360Data.aiSummary.pendingTasks}</p>
                        </div>
                        <div className="p-4 bg-white rounded-xl border border-[#1e3f53]/15 space-y-1">
                          <span className="font-bold text-[11px] uppercase tracking-wider block">
                            Pontos de Atenção Documentados
                          </span>
                          <p className="leading-relaxed">{mentee360Data.aiSummary.pointsOfAttention}</p>
                        </div>
                      </div>

                      <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl space-y-1">
                        <span className="font-bold text-[11px] uppercase tracking-wider block">
                          Próximas Ações Sugeridas pela Mentoria
                        </span>
                        <p className="leading-relaxed">{mentee360Data.aiSummary.suggestedNextActions}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="py-10 text-center text-xs text-[#1e3f53]/70">
                      Nenhum resumo gerado ainda. Clique no botão acima para sintetizar os dados com IA.
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab: DEVOLUTIVAS */}
              {mentee360Tab === 'devolutivas' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                        Devolutivas Registradas
                      </h3>
                      <p className="text-[11px] text-[#1e3f53]/70">
                        Histórico pedagógico de encontros individuais e orientações com campos sigilosos da equipe.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowDevolutivaModal(true)}
                      className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nova Devolutiva</span>
                    </button>
                  </div>

                  {mentee360Data?.devolutivas?.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                      Nenhuma devolutiva registrada para este mentorado ainda.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {mentee360Data.devolutivas.map((d: Devolutiva) => (
                        <div
                          key={d.id}
                          className="p-5 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15 space-y-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm text-[#1e3f53]">{d.title}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  d.isPublishedToMentee
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {d.isPublishedToMentee ? 'Publicado para Mentorado' : 'Oculto (Rascunho)'}
                              </span>
                              <span className="font-mono text-[11px] text-[#1e3f53]/70">{d.sessionDate}</span>
                            </div>
                          </div>

                          <p className="text-[#1e3f53]/85 leading-relaxed whitespace-pre-line">{d.mainText}</p>

                          {d.pointsOfAttention && (
                            <div className="p-3 bg-white rounded-lg border border-[#1e3f53]/10">
                              <strong className="block text-[11px] text-amber-900 mb-0.5">Pontos de Atenção:</strong>
                              <p className="text-[#1e3f53]/80">{d.pointsOfAttention}</p>
                            </div>
                          )}

                          {d.recommendations && (
                            <div className="p-3 bg-white rounded-lg border border-[#1e3f53]/10">
                              <strong className="block text-[11px] text-emerald-900 mb-0.5">Recomendações:</strong>
                              <p className="text-[#1e3f53]/80">{d.recommendations}</p>
                            </div>
                          )}

                          {d.internalNotes && (
                            <div className="p-3 bg-amber-50/70 rounded-lg border border-amber-200 text-amber-950 flex items-start gap-2">
                              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-800" />
                              <div>
                                <strong className="block text-[11px] text-amber-900 mb-0.5">
                                  Observações Internas Sigilosas (Apenas Equipe):
                                </strong>
                                <p className="leading-relaxed">{d.internalNotes}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab: TAREFAS */}
              {mentee360Tab === 'tarefas' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                        Tarefas do Mentorado
                      </h3>
                      <p className="text-[11px] text-[#1e3f53]/70">
                        Atribua planos de ação e tarefas práticas vinculadas ao desenvolvimento do mentorado.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowTaskModal(true)}
                      className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nova Tarefa</span>
                    </button>
                  </div>

                  {mentee360Data?.tasks?.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                      Nenhuma tarefa atribuída a este mentorado ainda.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {mentee360Data.tasks.map((t: TaskItem) => (
                        <div
                          key={t.id}
                          className="p-4 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15 flex items-center justify-between gap-4 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#1e3f53]">{t.title}</span>
                              <span className="px-2 py-0.2 bg-white border border-[#1e3f53]/15 rounded text-[10px] font-bold text-[#1e3f53]">
                                Prioridade {t.priority}
                              </span>
                              <span className="px-2 py-0.2 bg-[#1e3f53]/10 rounded text-[10px] font-bold text-[#1e3f53]">
                                {t.status}
                              </span>
                            </div>
                            {t.description && <p className="text-[#1e3f53]/75">{t.description}</p>}
                          </div>
                          <div className="font-mono text-[11px] text-[#1e3f53]/70 shrink-0">
                            Prazo: {t.dueDate?.split('-').reverse().join('/')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab: METAS */}
              {mentee360Tab === 'metas' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                        Metas de Evolução
                      </h3>
                      <p className="text-[11px] text-[#1e3f53]/70">
                        Metas mensais e objetivos de longo prazo definidos para o escritor/ilustrador.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowGoalModal(true)}
                      className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nova Meta</span>
                    </button>
                  </div>

                  {mentee360Data?.goals?.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                      Nenhuma meta cadastrada para este mentorado ainda.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {mentee360Data.goals.map((g: GoalItem) => (
                        <div
                          key={g.id}
                          className="p-4 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#1e3f53]">{g.title}</span>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.2 bg-white rounded border text-[10px] font-bold text-[#1e3f53]">
                                {g.period}
                              </span>
                              <span className="font-mono text-[11px] text-[#1e3f53]/70">
                                Prazo: {g.deadline?.split('-').reverse().join('/')}
                              </span>
                            </div>
                          </div>
                          {g.description && <p className="text-[#1e3f53]/75">{g.description}</p>}
                          <div className="flex items-center gap-3 pt-1">
                            <div className="flex-1 bg-[#1e3f53]/10 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-[#1e3f53] h-full rounded-full transition-all"
                                style={{ width: `${g.progressPercent}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold text-[#1e3f53]">
                              {g.progressPercent}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab: AGENDAMENTOS */}
              {mentee360Tab === 'agendamentos' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                        Mentorias e Encontros Individuais
                      </h3>
                      <p className="text-[11px] text-[#1e3f53]/70">
                        Agende sessões individuais com link do Meet e controle de presença.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowApptModal(true)}
                      className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agendar Mentoria</span>
                    </button>
                  </div>

                  {mentee360Data?.appointments?.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                      Nenhum agendamento registrado para este mentorado ainda.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {mentee360Data.appointments.map((a: Appointment) => (
                        <div
                          key={a.id}
                          className="p-4 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-[#1e3f53] text-white rounded text-[10px] font-bold">
                                {a.status}
                              </span>
                              <span className="font-mono text-[11px] font-semibold text-[#1e3f53]">
                                {a.date.split('-').reverse().join('/')} às {a.time} ({a.durationMinutes} min)
                              </span>
                            </div>
                            {a.notes && <p className="text-[#1e3f53]/75">{a.notes}</p>}
                          </div>

                          {a.meetUrl && (
                            <a
                              href={a.meetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl font-medium shrink-0"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Link da Sala</span>
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab: CHECKPOINTS */}
              {mentee360Tab === 'checkpoints' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                    Respostas dos Checkpoints
                  </h3>
                  {mentee360Data?.checkpoints?.length === 0 ? (
                    <p className="text-xs text-[#1e3f53]/70">Nenhum checkpoint respondido por este mentorado.</p>
                  ) : (
                    <div className="space-y-3">
                      {mentee360Data.checkpoints.map((sub: any) => (
                        <div key={sub.id} className="p-4 bg-[#f1f1f1]/50 rounded-xl border border-[#1e3f53]/15 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#1e3f53]">Checkpoint ID: {sub.checkpointId}</span>
                            <span className="font-mono text-[10px] text-[#1e3f53]/60">{sub.submittedAt || sub.createdAt}</span>
                          </div>
                          <div className="bg-white p-3 rounded-lg border border-[#1e3f53]/10 font-mono text-[11px]">
                            <pre className="whitespace-pre-wrap">{JSON.stringify(sub.answers, null, 2)}</pre>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sub-tab: PROJETOS E LIVROS */}
              {mentee360Tab === 'projetos_livros' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-6">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53] mb-3">
                      Livros Publicados ({mentee360Data?.books?.length || 0})
                    </h3>
                    {mentee360Data?.books?.length === 0 ? (
                      <p className="text-xs text-[#1e3f53]/70">Nenhum livro publicado cadastrado.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {mentee360Data.books.map((b: any) => (
                          <div key={b.id} className="p-3.5 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15 text-xs">
                            <h4 className="font-bold text-[#1e3f53]">{b.title}</h4>
                            <p className="text-[11px] text-[#1e3f53]/70 mt-1 line-clamp-2">{b.synopsis}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#1e3f53]/10">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53] mb-3">
                      Projetos em Andamento ({mentee360Data?.projects?.length || 0})
                    </h3>
                    {mentee360Data?.projects?.length === 0 ? (
                      <p className="text-xs text-[#1e3f53]/70">Nenhum projeto literário em andamento cadastrado.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {mentee360Data.projects.map((p: any) => (
                          <div key={p.id} className="p-3.5 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15 text-xs">
                            <h4 className="font-bold text-[#1e3f53]">{p.provisionalTitle}</h4>
                            <span className="inline-block px-2 py-0.5 bg-[#1e3f53]/10 text-[#1e3f53] rounded text-[10px] font-bold mt-1">
                              {p.currentStage}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-tab: MATERIAIS */}
              {mentee360Tab === 'materiais' && (
                <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e3f53]">
                    Materiais Cadastrados do Mentorado
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div className="p-4 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/15">
                      <strong className="block text-[#1e3f53] mb-1">Manual de Marca:</strong>
                      {mentee360Data?.brandManual ? (
                        <p className="text-[#1e3f53]/80">
                          {mentee360Data.brandManual.title} — {mentee360Data.brandManual.description}
                        </p>
                      ) : (
                        <span className="text-[#1e3f53]/60">Nenhum manual de marca enviado ainda.</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ======================================================== */
            /* LISTA GERAL DE MENTORADOS COM BUSCA E FILTROS           */
            /* ======================================================== */
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[#1e3f53]">Lista de Mentorados</h2>
                  <p className="text-xs text-[#1e3f53]/70">
                    Acompanhe escritores e ilustradores mentorados. Clique sobre qualquer um para abrir o painel individual 360°.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1e3f53]/50" />
                    <input
                      type="text"
                      placeholder="Buscar por nome ou e-mail..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3.5 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 bg-[#f1f1f1] border border-[#1e3f53]/15 rounded-xl text-xs text-[#1e3f53] font-medium"
                  >
                    <option value="all">Todos os Status</option>
                    <option value="approved">Ativos / Aprovados</option>
                    <option value="pending">Aguardando Aprovação</option>
                    <option value="suspended">Suspensos</option>
                  </select>
                </div>
              </div>

              {filteredMentees.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#1e3f53]/60">
                  Nenhum mentorado encontrado com os critérios selecionados.
                </div>
              ) : (
                <div className="divide-y divide-[#1e3f53]/10 border border-[#1e3f53]/15 rounded-2xl overflow-hidden">
                  {filteredMentees.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMenteeId(m.id)}
                      className="p-4 hover:bg-[#f1f1f1]/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#1e3f53]/10 text-[#1e3f53] flex items-center justify-center font-bold text-sm">
                          {m.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-[#1e3f53] hover:underline">
                              {m.fullName}
                            </span>
                            <span
                              className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                                m.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : m.status === 'pending'
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-red-50 text-red-800'
                              }`}
                            >
                              {m.status === 'approved' ? 'Ativo' : m.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#1e3f53]/70">
                            {m.specialty || 'Mentorado(a)'} · {m.recoveryEmail || 'Sem e-mail'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedMenteeId(m.id)}
                          className="px-3 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] transition-colors"
                        >
                          Painel 360°
                        </button>
                        {m.status === 'approved' ? (
                          <button
                            onClick={() => handleSuspend(m.id)}
                            title="Suspender acesso"
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <PauseCircle className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleReactivate(m.id)}
                            title="Reativar acesso"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <PlayCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. APROVAÇÕES DE CADASTRO */}
      {/* ======================================================== */}
      {activeAdminView === 'approvals' && !selectedMenteeId && (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
            <div>
              <h2 className="text-base font-bold text-[#1e3f53]">
                Solicitações de Cadastro Pendentes ({pendingUsers.length})
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Apenas após a aprovação expressa da equipe o mentorado conseguirá efetuar login no portal.
              </p>
            </div>
          </div>

          {pendingUsers.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#1e3f53]/60">
              Não há cadastros pendentes de aprovação no momento.
            </div>
          ) : (
            <div className="divide-y divide-[#1e3f53]/10 border border-[#1e3f53]/15 rounded-2xl overflow-hidden">
              {pendingUsers.map((p) => (
                <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <h3 className="font-bold text-[#1e3f53]">{p.fullName}</h3>
                    <p className="text-[#1e3f53]/70 text-[11px]">
                      {p.specialty || 'Mentorado(a)'} · E-mail: {p.recoveryEmail || 'Não informado'} · Solicitado em:{' '}
                      {p.createdAt.split('T')[0].split('-').reverse().join('/')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(p.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Liberar Acesso</span>
                    </button>
                    <button
                      onClick={() => handleSuspend(p.id)}
                      className="px-3 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl font-medium transition-colors cursor-pointer"
                    >
                      Recusar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVA DEVOLUTIVA (360) */}
      {/* ======================================================== */}
      {showDevolutivaModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative my-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <h3 className="text-base font-bold text-[#1e3f53]">Cadastrar Devolutiva Pedagógica</h3>
              <button onClick={() => setShowDevolutivaModal(false)} className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold">
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Título da Devolutiva *</label>
                <input
                  type="text"
                  value={devTitle}
                  onChange={(e) => setDevTitle(e.target.value)}
                  placeholder="Ex.: Devolutiva Encontro 02 — Estrutura e Arco de Personagens"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Data da Sessão *</label>
                  <input
                    type="date"
                    value={devSessionDate}
                    onChange={(e) => setDevSessionDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Visibilidade</label>
                  <select
                    value={devIsPublished ? 'true' : 'false'}
                    onChange={(e) => setDevIsPublished(e.target.value === 'true')}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="true">Publicado para o mentorado</option>
                    <option value="false">Oculto (Rascunho interno)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Texto Principal / Parecer</label>
                <textarea
                  rows={3}
                  value={devMainText}
                  onChange={(e) => setDevMainText(e.target.value)}
                  placeholder="Análise do desenvolvimento, pontos fortes demonstrados..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Pontos de Atenção</label>
                <input
                  type="text"
                  value={devPointsOfAttention}
                  onChange={(e) => setDevPointsOfAttention(e.target.value)}
                  placeholder="Aspectos que demandam maior dedicação..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Recomendações Práticas</label>
                <input
                  type="text"
                  value={devRecommendations}
                  onChange={(e) => setDevRecommendations(e.target.value)}
                  placeholder="Exercícios e leituras sugeridas..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              {/* Internal Notes: SECRET FOR TEAM */}
              <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200">
                <label className="block font-semibold text-amber-950 mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-800" />
                  Observações Internas Sigilosas (Apenas Equipe Plano Diretor)
                </label>
                <textarea
                  rows={2}
                  value={devInternalNotes}
                  onChange={(e) => setDevInternalNotes(e.target.value)}
                  placeholder="Anotações sigilosas que o mentorado NUNCA visualizará..."
                  className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs text-amber-950"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end gap-2 text-xs">
              <button onClick={() => setShowDevolutivaModal(false)} className="px-4 py-2 border rounded-xl">
                Cancelar
              </button>
              <button onClick={handleCreateDevolutiva} className="px-4 py-2 bg-[#1e3f53] text-white font-medium rounded-xl">
                Salvar Devolutiva
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVA TAREFA (360) */}
      {/* ======================================================== */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <h3 className="text-sm font-bold text-[#1e3f53]">Atribuir Tarefa ao Mentorado</h3>
              <button onClick={() => setShowTaskModal(false)} className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold">✕</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Título da Tarefa *</label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Ex.: Revisar diálogo da cena 04 do capítulo 02"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Prazo de Entrega *</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Prioridade</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="Baixa">Baixa</option>
                    <option value="Média">Média</option>
                    <option value="Alta">Alta</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Instruções da Tarefa</label>
                <textarea
                  rows={2}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Detalhes ou critérios de aceitação..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end gap-2 text-xs">
              <button onClick={() => setShowTaskModal(false)} className="px-4 py-2 border rounded-xl">Cancelar</button>
              <button onClick={handleCreateTask} className="px-4 py-2 bg-[#1e3f53] text-white font-medium rounded-xl">Atribuir Tarefa</button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVA META (360) */}
      {/* ======================================================== */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <h3 className="text-sm font-bold text-[#1e3f53]">Cadastrar Meta para o Mentorado</h3>
              <button onClick={() => setShowGoalModal(false)} className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold">✕</button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Título da Meta *</label>
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="Ex.: Concluir primeiro rascunho de 30 mil palavras"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Período</label>
                  <select
                    value={goalPeriod}
                    onChange={(e) => setGoalPeriod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="Mensal">Meta Mensal</option>
                    <option value="Longo Prazo">Longo Prazo</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Prazo Final *</label>
                  <input
                    type="date"
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Progresso Inicial (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={goalProgress}
                  onChange={(e) => setGoalProgress(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={goalDesc}
                  onChange={(e) => setGoalDesc(e.target.value)}
                  placeholder="Critérios da meta..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end gap-2 text-xs">
              <button onClick={() => setShowGoalModal(false)} className="px-4 py-2 border rounded-xl">Cancelar</button>
              <button onClick={handleCreateGoal} className="px-4 py-2 bg-[#1e3f53] text-white font-medium rounded-xl">Salvar Meta</button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVO AGENDAMENTO (360) */}
      {/* ======================================================== */}
      {showApptModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <h3 className="text-sm font-bold text-[#1e3f53]">Agendar Encontro Individual</h3>
              <button onClick={() => setShowApptModal(false)} className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold">✕</button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Data *</label>
                  <input
                    type="date"
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Horário *</label>
                  <input
                    type="time"
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Duração (minutos)</label>
                  <input
                    type="number"
                    value={apptDuration}
                    onChange={(e) => setApptDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">Link do Meet</label>
                  <input
                    type="url"
                    value={apptMeetUrl}
                    onChange={(e) => setApptMeetUrl(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Pauta / Observações</label>
                <textarea
                  rows={2}
                  value={apptNotes}
                  onChange={(e) => setApptNotes(e.target.value)}
                  placeholder="Tópicos a alinhar na mentoria..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end gap-2 text-xs">
              <button onClick={() => setShowApptModal(false)} className="px-4 py-2 border rounded-xl">Cancelar</button>
              <button onClick={handleCreateAppointment} className="px-4 py-2 bg-[#1e3f53] text-white font-medium rounded-xl">Confirmar Agendamento</button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: REDEFINIR SENHA ADMINISTRATIVA */}
      {/* ======================================================== */}
      {showResetPassModal && resetTargetUser && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#1e3f53]">
              Redefinir Senha de {resetTargetUser.fullName}
            </h3>
            <p className="text-xs text-[#1e3f53]/70">
              Digite uma nova senha segura para o mentorado. Todas as sessões anteriores serão encerradas.
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Nova Senha</label>
              <input
                type="password"
                value={newAdminSetPass}
                onChange={(e) => setNewAdminSetPass(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
              />
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button onClick={() => setShowResetPassModal(false)} className="px-4 py-2 border rounded-xl">Cancelar</button>
              <button onClick={handleAdminResetPassword} className="px-4 py-2 bg-[#1e3f53] text-white font-medium rounded-xl">Salvar Nova Senha</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
