import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type {
  Devolutiva,
  CheckpointForm,
  CheckpointSubmission,
  Appointment,
  TaskItem,
  GoalItem,
} from '../types/index.ts';
import {
  Users2,
  FileCheck2,
  Calendar,
  CheckSquare,
  Target,
  Clock,
  Video,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  Paperclip,
  ShieldAlert,
} from 'lucide-react';

export function MentoriasView() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [activeSubTab, setActiveSubTab] = useState<
    'devolutivas' | 'checkpoints' | 'agendamentos' | 'tarefas' | 'metas'
  >('devolutivas');

  // Devolutivas
  const [devolutivas, setDevolutivas] = useState<Devolutiva[]>([]);
  const [selectedDevolutiva, setSelectedDevolutiva] = useState<Devolutiva | null>(null);

  // Checkpoints
  const [checkpoints, setCheckpoints] = useState<CheckpointForm[]>([]);
  const [submissions, setSubmissions] = useState<CheckpointSubmission[]>([]);
  const [activeCheckpoint, setActiveCheckpoint] = useState<CheckpointForm | null>(null);
  const [formAnswers, setFormAnswers] = useState<Record<string, any>>({});
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  // Agendamentos
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showRequestAppt, setShowRequestAppt] = useState(false);
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState('19:30');
  const [apptNotes, setApptNotes] = useState('');
  const [apptMeetUrl, setApptMeetUrl] = useState('');

  // Tarefas
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDate, setTaskDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<'Baixa' | 'Média' | 'Alta'>('Média');

  // Metas
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalPeriod, setGoalPeriod] = useState<'Mensal' | 'Longo Prazo'>('Mensal');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalProgress, setGoalProgress] = useState(0);

  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [devs, chks, subs, appts, tsks, gls] = await Promise.all([
          api.getDevolutivas(),
          api.getCheckpoints(),
          api.getCheckpointSubmissions(),
          api.getAppointments(),
          api.getTasks(),
          api.getGoals(),
        ]);
        setDevolutivas(devs);
        setCheckpoints(chks);
        setSubmissions(subs);
        setAppointments(appts);
        setTasks(tsks);
        setGoals(gls);

        if (chks.length > 0) {
          setActiveCheckpoint(chks[0]);
          const existingSub = subs.find((s) => s.checkpointId === chks[0].id);
          if (existingSub) {
            setFormAnswers(existingSub.answers || {});
          }
        }
      } catch (err) {
        console.error('Erro ao carregar dados de mentoria:', err);
      }
    }
    loadData();
  }, []);

  // Request Appointment
  const handleRequestAppointment = async () => {
    if (!apptDate || !apptTime) {
      alert('Data e horário são obrigatórios.');
      return;
    }
    try {
      const newAppt = await api.createAppointment({
        date: apptDate,
        time: apptTime,
        notes: apptNotes,
        meetUrl: apptMeetUrl,
      });
      setAppointments([newAppt, ...appointments]);
      setShowRequestAppt(false);
      setApptDate('');
      setApptNotes('');
      showFeedback('Solicitação de mentoria enviada para confirmação da equipe!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Submit Checkpoint
  const handleSubmitCheckpoint = async (status: 'draft' | 'submitted') => {
    if (!activeCheckpoint) return;
    setIsSubmittingForm(true);
    try {
      const sub = await api.submitCheckpoint({
        checkpointId: activeCheckpoint.id,
        answers: formAnswers,
        status,
      });
      setSubmissions([sub, ...submissions.filter((s) => s.id !== sub.id)]);
      showFeedback(
        status === 'submitted'
          ? 'Checkpoint enviado com sucesso para a equipe GC!'
          : 'Rascunho do checkpoint salvo.'
      );
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSubmittingForm(false);
    }
  };

  // Toggle Task Status
  const handleToggleTask = async (task: TaskItem) => {
    const nextStatus =
      task.status === 'Concluída'
        ? 'Pendente'
        : task.status === 'Pendente'
        ? 'Em andamento'
        : 'Concluída';
    try {
      await api.updateTask(task.id, { status: nextStatus });
      setTasks(tasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
      showFeedback(`Tarefa atualizada para: ${nextStatus}`);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Update Goal Progress
  const handleUpdateGoalProgress = async (goal: GoalItem, progress: number) => {
    const note = prompt('Anotação de atualização de progresso:', `Progresso ajustado para ${progress}%`);
    try {
      await api.updateGoal(goal.id, {
        progressPercent: progress,
        status: progress >= 100 ? 'Alcançada' : 'Em andamento',
        updateNote: note || undefined,
      });
      setGoals(
        goals.map((g) =>
          g.id === goal.id
            ? {
                ...g,
                progressPercent: progress,
                status: progress >= 100 ? 'Alcançada' : 'Em andamento',
              }
            : g
        )
      );
      showFeedback('Progresso da meta salvo!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e3f53]/15 pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#1e3f53] tracking-tight">Mentorias Individuais</h1>
          <p className="text-xs text-[#1e3f53]/70 mt-1">
            Devolutivas dos encontros, checkpoints mensais, agendamentos, tarefas e metas
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#1e3f53]/15 overflow-x-auto self-start">
          <button
            onClick={() => setActiveSubTab('devolutivas')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'devolutivas' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Users2 className="w-3.5 h-3.5" />
            Devolutivas ({devolutivas.length})
          </button>
          <button
            onClick={() => setActiveSubTab('checkpoints')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'checkpoints' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Checkpoint Literário
          </button>
          <button
            onClick={() => setActiveSubTab('agendamentos')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'agendamentos' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Agendamentos
          </button>
          <button
            onClick={() => setActiveSubTab('tarefas')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'tarefas' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Tarefas ({tasks.filter((t) => t.status !== 'Concluída').length})
          </button>
          <button
            onClick={() => setActiveSubTab('metas')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'metas' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Metas ({goals.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. DEVOLUTIVAS */}
      {/* ======================================================== */}
      {activeSubTab === 'devolutivas' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Histórico de Devolutivas
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Registros analíticos e orientações estratégicas emitidas pela mentora após cada sessão individual
              </p>
            </div>
          </div>

          {devolutivas.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
              <Users2 className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1e3f53]">Nenhuma devolutiva publicada no momento</p>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                Após suas sessões de mentoria individual com Gisella ou Milena, os apontamentos detalhados e próximos passos serão documentados aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {devolutivas.map((dev) => (
                <div
                  key={dev.id}
                  onClick={() => setSelectedDevolutiva(dev)}
                  className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 hover:border-[#1e3f53]/40 transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-[#1e3f53]/60">
                      <span>Sessão de {dev.sessionDate}</span>
                      <span>{dev.isPublishedToMentee ? 'Liberada' : 'Rascunho'}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1e3f53]">{dev.title}</h3>
                    <p className="text-xs text-[#1e3f53]/80 line-clamp-3 leading-relaxed">
                      {dev.mainText}
                    </p>
                    {dev.pointsOfAttention && (
                      <div className="text-[11px] text-[#1e3f53]/80 bg-[#f1f1f1]/60 p-2.5 rounded-xl border border-[#1e3f53]/10">
                        <strong>Pontos de atenção:</strong> {dev.pointsOfAttention}
                      </div>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between text-xs font-semibold text-[#1e3f53]">
                    <span>Ver relatório completo</span>
                    <span>→</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Devolutiva Modal */}
          {selectedDevolutiva && (
            <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-2xl w-full p-6 sm:p-7 relative max-h-[90vh] overflow-y-auto space-y-4">
                <div className="flex items-start justify-between pb-3 border-b border-[#1e3f53]/10">
                  <div>
                    <span className="text-[10px] text-[#1e3f53]/60 block font-mono">
                      Data da Mentoria: {selectedDevolutiva.sessionDate}
                    </span>
                    <h3 className="text-lg font-bold text-[#1e3f53] mt-0.5">
                      {selectedDevolutiva.title}
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedDevolutiva(null)}
                    className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold p-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-4 text-xs text-[#1e3f53]">
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] mb-1.5">
                      1. Síntese do Encontro
                    </h4>
                    <p className="leading-relaxed bg-[#f1f1f1]/40 p-3.5 rounded-xl border border-[#1e3f53]/10 whitespace-pre-line">
                      {selectedDevolutiva.mainText}
                    </p>
                  </div>

                  {selectedDevolutiva.pointsOfAttention && (
                    <div>
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] mb-1.5">
                        2. Pontos de Atenção & Cuidados Narrativos
                      </h4>
                      <p className="leading-relaxed bg-[#f1f1f1]/40 p-3.5 rounded-xl border border-[#1e3f53]/10 whitespace-pre-line">
                        {selectedDevolutiva.pointsOfAttention}
                      </p>
                    </div>
                  )}

                  {selectedDevolutiva.recommendations && (
                    <div>
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] mb-1.5">
                        3. Recomendações Estratégicas
                      </h4>
                      <p className="leading-relaxed bg-[#f1f1f1]/40 p-3.5 rounded-xl border border-[#1e3f53]/10 whitespace-pre-line">
                        {selectedDevolutiva.recommendations}
                      </p>
                    </div>
                  )}

                  {selectedDevolutiva.nextSteps && (
                    <div>
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] mb-1.5">
                        4. Próximos Passos para o Próximo Ciclo
                      </h4>
                      <p className="leading-relaxed bg-[#f1f1f1]/40 p-3.5 rounded-xl border border-[#1e3f53]/10 whitespace-pre-line font-medium">
                        {selectedDevolutiva.nextSteps}
                      </p>
                    </div>
                  )}

                  {isAdmin && selectedDevolutiva.internalNotes && (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                      <span className="text-[10px] font-bold uppercase tracking-wider block mb-1">
                        🔒 Anotações Internas da Equipe (Visível apenas para administradores)
                      </span>
                      <p className="text-xs leading-relaxed">{selectedDevolutiva.internalNotes}</p>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end">
                  <button
                    onClick={() => setSelectedDevolutiva(null)}
                    className="px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. CHECKPOINT LITERÁRIO */}
      {/* ======================================================== */}
      {activeSubTab === 'checkpoints' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
              Checkpoint de Acompanhamento Literário
            </h2>
            <p className="text-xs text-[#1e3f53]/70">
              Instrumento periódico para diagnosticar o avanço na escrita, ilustrações, bloqueios criativos e ritmo de postagens
            </p>
          </div>

          <div className="p-3 bg-[#f1f1f1] border border-[#1e3f53]/10 rounded-xl text-[11px] text-[#1e3f53]/80">
            <strong>Esclarecimento ético:</strong> Este formulário é um instrumento exclusivamente didático e estratégico de acompanhamento da mentoria literária, não constituindo avaliação psicológica ou médica.
          </div>

          {activeCheckpoint && (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-6">
              <div className="pb-4 border-b border-[#1e3f53]/10">
                <h3 className="text-base font-bold text-[#1e3f53]">{activeCheckpoint.title}</h3>
                <p className="text-xs text-[#1e3f53]/70 mt-1">{activeCheckpoint.description}</p>
              </div>

              <div className="space-y-5">
                {activeCheckpoint.questions.map((q, idx) => (
                  <div key={q.id} className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1e3f53]">
                      {idx + 1}. {q.label} {q.required && <span className="text-red-500">*</span>}
                    </label>
                    {q.helpText && (
                      <span className="text-[11px] text-[#1e3f53]/60 block">{q.helpText}</span>
                    )}

                    {q.type === 'text' && (
                      <textarea
                        rows={3}
                        value={formAnswers[q.id] || ''}
                        onChange={(e) => setFormAnswers({ ...formAnswers, [q.id]: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                      />
                    )}

                    {q.type === 'shortText' && (
                      <input
                        type="text"
                        value={formAnswers[q.id] || ''}
                        onChange={(e) => setFormAnswers({ ...formAnswers, [q.id]: e.target.value })}
                        className="w-full px-3.5 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                      />
                    )}

                    {q.type === 'singleChoice' && q.options && (
                      <div className="space-y-1.5 pt-1">
                        {q.options.map((opt) => (
                          <label key={opt} className="flex items-center gap-2 text-xs text-[#1e3f53] cursor-pointer">
                            <input
                              type="radio"
                              name={q.id}
                              value={opt}
                              checked={formAnswers[q.id] === opt}
                              onChange={() => setFormAnswers({ ...formAnswers, [q.id]: opt })}
                              className="text-[#1e3f53] focus:ring-[#1e3f53]"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#1e3f53]/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmittingForm}
                  onClick={() => handleSubmitCheckpoint('draft')}
                  className="px-4 py-2 border border-[#1e3f53]/20 hover:bg-[#1e3f53]/10 text-[#1e3f53] text-xs font-medium rounded-xl cursor-pointer"
                >
                  Salvar Rascunho
                </button>
                <button
                  type="button"
                  disabled={isSubmittingForm}
                  onClick={() => handleSubmitCheckpoint('submitted')}
                  className="px-5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingForm ? 'Enviando...' : 'Enviar Checkpoint para a Equipe'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. AGENDAMENTOS */}
      {/* ======================================================== */}
      {activeSubTab === 'agendamentos' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Agendamento de Mentorias Individuais
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Solicite horários de mentoria e consulte os links de videochamada confirmados
              </p>
            </div>

            <button
              onClick={() => setShowRequestAppt(!showRequestAppt)}
              className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Solicitar Mentoria Individual</span>
            </button>
          </div>

          {showRequestAppt && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">
                Solicitar Horário de Mentoria
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Data Pretendida *</label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Horário *</label>
                  <input
                    type="time"
                    required
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Pauta ou Dúvidas Principais</label>
                <input
                  type="text"
                  placeholder="Ex.: Revisão do capítulo 3 e definição de título"
                  value={apptNotes}
                  onChange={(e) => setApptNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              <div className="p-3 bg-[#f1f1f1] rounded-xl text-[11px] text-[#1e3f53]/70">
                A solicitação passará pela validação de disponibilidade da agenda antes da confirmação final.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestAppt(false)}
                  className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleRequestAppointment}
                  className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Enviar Solicitação
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {appointments.map((appt) => (
              <div key={appt.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#1e3f53]/70 mb-2">
                    <span className="font-semibold text-[#1e3f53]">{appt.status}</span>
                    <span className="font-mono">{appt.durationMinutes} min</span>
                  </div>
                  <div className="text-sm font-bold text-[#1e3f53] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#1e3f53]" />
                    <span>{appt.date} às {appt.time}</span>
                  </div>
                  {appt.notes && (
                    <p className="text-xs text-[#1e3f53]/80 mt-2 leading-relaxed bg-[#f1f1f1]/50 p-2.5 rounded-xl border border-[#1e3f53]/10">
                      {appt.notes}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#1e3f53]/10 mt-4 flex items-center justify-between">
                  {appt.meetUrl ? (
                    <a
                      href={appt.meetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3f53] hover:underline"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Link da Reunião</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#1e3f53]/50">Link disponibilizado após confirmação</span>
                  )}

                  {isAdmin && appt.status === 'Solicitado' && (
                    <button
                      onClick={async () => {
                        const meet = prompt('Informe o link do Google Meet:', 'https://meet.google.com/pdr-gc-mentoria');
                        await api.updateAppointment(appt.id, {
                          status: 'Confirmado',
                          meetUrl: meet || undefined,
                        });
                        setAppointments(
                          appointments.map((a) => (a.id === appt.id ? { ...a, status: 'Confirmado', meetUrl: meet || a.meetUrl } : a))
                        );
                        showFeedback('Mentoria confirmada!');
                      }}
                      className="text-xs font-semibold text-[#1e3f53] bg-[#1e3f53]/10 px-2 py-1 rounded-lg"
                    >
                      Confirmar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. TAREFAS */}
      {/* ======================================================== */}
      {activeSubTab === 'tarefas' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Tarefas e Compromissos de Produção
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Acompanhe as tarefas passadas pela equipe para o seu ciclo de mentoria
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setShowAddTask(!showAddTask)}
                className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Tarefa</span>
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 overflow-hidden">
            <div className="divide-y divide-[#1e3f53]/10">
              {tasks.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#1e3f53]/70">
                  Nenhuma tarefa registrada no momento.
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f1f1f1]/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={task.status === 'Concluída'}
                        onChange={() => handleToggleTask(task)}
                        className="mt-1 rounded text-[#1e3f53] focus:ring-[#1e3f53] cursor-pointer"
                      />
                      <div>
                        <h4
                          className={`text-xs font-bold text-[#1e3f53] ${
                            task.status === 'Concluída' ? 'line-through opacity-60' : ''
                          }`}
                        >
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="text-xs text-[#1e3f53]/70 mt-0.5">{task.description}</p>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-[#1e3f53]/60 mt-1">
                          <span>Prazo: {task.dueDate}</span>
                          <span>·</span>
                          <span>Prioridade: {task.priority}</span>
                          <span>·</span>
                          <span>Status: {task.status}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleTask(task)}
                      className="self-end sm:self-center px-3 py-1 bg-[#1e3f53]/10 hover:bg-[#1e3f53]/20 text-[#1e3f53] text-[11px] font-medium rounded-lg cursor-pointer"
                    >
                      {task.status === 'Concluída' ? 'Reabrir' : 'Concluir'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. METAS */}
      {/* ======================================================== */}
      {activeSubTab === 'metas' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Metas Mensais e de Longo Prazo
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Acompanhamento quantitativo e qualitativo do seu crescimento literário
              </p>
            </div>

            <button
              onClick={() => setShowAddGoal(!showAddGoal)}
              className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Meta</span>
            </button>
          </div>

          {showAddGoal && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">Cadastrar Meta</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título da Meta *</label>
                  <input
                    type="text"
                    required
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="Ex.: Escrever 10.000 palavras no mês"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Período</label>
                  <select
                    value={goalPeriod}
                    onChange={(e) => setGoalPeriod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="Mensal">Mensal</option>
                    <option value="Longo Prazo">Longo Prazo</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Prazo de Conclusão *</label>
                  <input
                    type="date"
                    required
                    value={goalDeadline}
                    onChange={(e) => setGoalDeadline(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Progresso Inicial (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={goalProgress}
                    onChange={(e) => setGoalProgress(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddGoal(false)}
                  className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!goalTitle || !goalDeadline) return;
                    const newGoal = await api.createGoal({
                      title: goalTitle,
                      period: goalPeriod,
                      deadline: goalDeadline,
                      progressPercent: goalProgress,
                    });
                    setGoals([...goals, newGoal]);
                    setShowAddGoal(false);
                    setGoalTitle('');
                    showFeedback('Meta cadastrada!');
                  }}
                  className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Salvar Meta
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {goals.map((goal) => (
              <div key={goal.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-[#1e3f53]/70">
                  <span className="font-semibold text-[#1e3f53]">{goal.period}</span>
                  <span>Prazo: {goal.deadline}</span>
                </div>
                <h3 className="text-sm font-bold text-[#1e3f53]">{goal.title}</h3>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium text-[#1e3f53]">
                    <span>Progresso</span>
                    <span>{goal.progressPercent}%</span>
                  </div>
                  <div className="w-full h-2 bg-[#f1f1f1] rounded-full overflow-hidden border border-[#1e3f53]/10">
                    <div
                      className="h-full bg-[#1e3f53] transition-all duration-300"
                      style={{ width: `${goal.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#1e3f53]">Status: {goal.status}</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleUpdateGoalProgress(goal, Math.min(100, goal.progressPercent + 25))}
                      className="px-2 py-1 bg-[#1e3f53]/10 hover:bg-[#1e3f53]/20 text-[#1e3f53] text-[10px] font-semibold rounded-md"
                    >
                      +25%
                    </button>
                    <button
                      onClick={() => handleUpdateGoalProgress(goal, 100)}
                      className="px-2 py-1 bg-[#1e3f53] text-white text-[10px] font-semibold rounded-md"
                    >
                      Concluir
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
