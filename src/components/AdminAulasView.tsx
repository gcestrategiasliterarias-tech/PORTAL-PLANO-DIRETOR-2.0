import { useState, useEffect } from 'react';
import { api } from '../lib/api.ts';
import type { CalendarEvent } from '../types/index.ts';
import {
  Calendar as CalendarIcon,
  Clock,
  Video,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Search,
} from 'lucide-react';

export function AdminAulasView() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('19:30');
  const [formEndTime, setFormEndTime] = useState('21:00');
  const [formDescription, setFormDescription] = useState('');
  const [formMeetUrl, setFormMeetUrl] = useState('');
  const [formStatus, setFormStatus] = useState<'Confirmado' | 'Pendente' | 'Cancelado' | 'Realizado'>('Confirmado');
  const [isSaving, setIsSaving] = useState(false);

  const showNotification = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await api.getEvents();
      setEvents(data);
    } catch (err) {
      console.error('Erro ao carregar aulas do calendário:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingEvent(null);
    setFormTitle('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormStartTime('19:30');
    setFormEndTime('21:00');
    setFormDescription('');
    setFormMeetUrl('');
    setFormStatus('Confirmado');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (evt: CalendarEvent) => {
    setEditingEvent(evt);
    setFormTitle(evt.title);
    setFormDate(evt.date);
    setFormStartTime(evt.startTime);
    setFormEndTime(evt.endTime);
    setFormDescription(evt.description || '');
    setFormMeetUrl(evt.meetUrl || '');
    setFormStatus(evt.status || 'Confirmado');
    setIsModalOpen(true);
  };

  const handleSaveEvent = async () => {
    if (!formTitle.trim() || !formDate) {
      alert('Por favor, informe o título e a data da aula.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingEvent) {
        await api.updateEvent(editingEvent.id, {
          title: formTitle.trim(),
          date: formDate,
          startTime: formStartTime,
          endTime: formEndTime,
          description: formDescription.trim(),
          meetUrl: formMeetUrl.trim() || undefined,
          status: formStatus,
        });
        showNotification('Aula atualizada no cronograma!');
      } else {
        await api.createEvent({
          title: formTitle.trim(),
          date: formDate,
          startTime: formStartTime,
          endTime: formEndTime,
          description: formDescription.trim(),
          meetUrl: formMeetUrl.trim() || undefined,
          status: formStatus,
          targetUserIds: 'all',
        });
        showNotification('Nova aula agendada no cronograma!');
      }
      setIsModalOpen(false);
      await loadEvents();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar aula.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm('Deseja realmente excluir esta aula do calendário?')) return;
    try {
      await api.deleteEvent(id);
      showNotification('Aula excluída.');
      await loadEvents();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir aula.');
    }
  };

  const filteredEvents = events
    .filter((e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      (e.description && e.description.toLowerCase().includes(search.toLowerCase())) ||
      e.date.includes(search)
    )
    .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
            Gestão Pedagógica · Cronograma Geral
          </span>
          <h1 className="text-2xl font-bold text-[#1e3f53]">
            Calendário de Aulas
          </h1>
          <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl">
            Gerencie os encontros ao vivo, aulas em grupo, tira-dúvidas e oficinas. As aulas cadastradas aqui alimentam diretamente o calendário dos mentorados.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Nova Aula</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Search and summary */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1e3f53]/50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, conteúdo ou data..."
            className="w-full pl-9 pr-3.5 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
          />
        </div>

        <span className="text-xs text-[#1e3f53]/70 font-medium">
          Total de {events.length} aula(s) registrada(s)
        </span>
      </div>

      {/* Events List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center text-xs text-[#1e3f53]/60">
          Carregando calendário de aulas...
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center space-y-2">
          <CalendarIcon className="w-8 h-8 text-[#1e3f53]/40 mx-auto" />
          <h3 className="text-sm font-bold text-[#1e3f53]">Nenhuma aula encontrada</h3>
          <p className="text-xs text-[#1e3f53]/70">
            Cadastre a primeira aula clicando no botão acima.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 divide-y divide-[#1e3f53]/10 overflow-hidden">
          {filteredEvents.map((evt) => (
            <div
              key={evt.id}
              className="p-5 hover:bg-[#f1f1f1]/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Event Info */}
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-[#1e3f53]/10 text-[#1e3f53] rounded-md text-[10px] font-bold">
                    {evt.status || 'Confirmado'}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-mono text-[#1e3f53]/80">
                    <CalendarIcon className="w-3.5 h-3.5 text-[#1e3f53]" />
                    <span>{evt.date.split('-').reverse().join('/')}</span>
                    <span>·</span>
                    <Clock className="w-3.5 h-3.5 text-[#1e3f53]" />
                    <span>{evt.startTime} às {evt.endTime}</span>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-[#1e3f53]">{evt.title}</h3>
                {evt.description && (
                  <p className="text-xs text-[#1e3f53]/75 leading-relaxed">{evt.description}</p>
                )}
              </div>

              {/* Event Actions & Link */}
              <div className="flex items-center gap-2 shrink-0">
                {evt.meetUrl && (
                  <a
                    href={evt.meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-medium transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Link da Aula</span>
                  </a>
                )}

                <button
                  onClick={() => handleOpenEditModal(evt)}
                  title="Editar aula"
                  className="p-2 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl transition-colors cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteEvent(evt.id)}
                  title="Excluir aula"
                  className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: CADASTRO / EDIÇÃO DE AULA */}
      {/* ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <div>
                <h3 className="text-base font-bold text-[#1e3f53]">
                  {editingEvent ? 'Editar Aula do Calendário' : 'Cadastrar Nova Aula'}
                </h3>
                <p className="text-xs text-[#1e3f53]/70">
                  Defina data, horário e link de acesso para os mentorados
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Título da aula */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Título da Aula <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Oficina de Escrita Criativa — Construção de Personagens"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                />
              </div>

              {/* Data e horários */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Data da Aula <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Horário de Início <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Horário de Término <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={formEndTime}
                    onChange={(e) => setFormEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>
              </div>

              {/* Link de acesso à aula */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Link de Acesso à Aula (Google Meet, Zoom, etc.)
                </label>
                <input
                  type="url"
                  value={formMeetUrl}
                  onChange={(e) => setFormMeetUrl(e.target.value)}
                  placeholder="https://meet.google.com/xyz-abcd-efg"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                />
              </div>

              {/* Descrição ou conteúdo previsto */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Descrição ou Conteúdo Previsto
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Temas abordados no encontro, preparação prévia recomendada, materiais necessários..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53] leading-relaxed"
                />
              </div>

              {/* Status da aula */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Status da Aula
                </label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                >
                  <option value="Confirmado">Confirmado</option>
                  <option value="Pendente">Pendente</option>
                  <option value="Realizado">Realizado</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-[#1e3f53]/20 text-[#1e3f53] text-xs font-medium rounded-xl hover:bg-[#1e3f53]/5 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveEvent}
                disabled={isSaving}
                className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Salvando...' : editingEvent ? 'Atualizar Aula' : 'Salvar Aula'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
