import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { EditorialPost, EditorialStatus } from '../types/index.ts';
import {
  Calendar as CalendarIcon,
  List as ListIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  FileText,
  Eye,
} from 'lucide-react';

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const FORMAT_OPTIONS = [
  'Reels',
  'Carrossel',
  'Imagem estática',
  'Stories',
  'Vídeo longo',
  'Artigo / Newsletter',
  'Post de texto',
];

const STATUS_OPTIONS: EditorialStatus[] = [
  'Ideia',
  'Planejado',
  'Em produção',
  'Publicado',
  'Cancelado',
];

interface MeuCalendarioEditorialProps {
  embedded?: boolean;
}

export function MeuCalendarioEditorial({ embedded = false }: MeuCalendarioEditorialProps) {
  const { user } = useAuth();
  const today = new Date();

  // View mode: 'calendar' (calendário mensal) or 'list' (lista organizada)
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  // Month and Year state for calendar view
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth());

  // Shared posts state
  const [posts, setPosts] = useState<EditorialPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Filters for list view
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<string>('all');

  // Modal state (Create / Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<EditorialPost | null>(null);

  // Form fields
  const [formTitle, setFormTitle] = useState('');
  const [formPlannedDate, setFormPlannedDate] = useState('');
  const [formFormat, setFormFormat] = useState('Reels');
  const [formTheme, setFormTheme] = useState('');
  const [formGoal, setFormGoal] = useState('');
  const [formStatus, setFormStatus] = useState<EditorialStatus>('Planejado');
  const [formScript, setFormScript] = useState('');
  const [formReferenceLinks, setFormReferenceLinks] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Detail preview modal
  const [previewPost, setPreviewPost] = useState<EditorialPost | null>(null);

  const showNotification = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  // Load calendar posts from API
  const loadPosts = async () => {
    try {
      setLoading(true);
      const data = await api.getEditorialCalendars();
      setPosts(data);
    } catch (err) {
      console.error('Erro ao carregar calendário editorial:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  // Calendar calculations
  const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 is Sunday
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedMonth((prev) => prev + 1);
    }
  };

  const handleGoToToday = () => {
    setSelectedYear(today.getFullYear());
    setSelectedMonth(today.getMonth());
  };

  // Open modal to create a post for a specific date or today
  const handleOpenCreateModal = (defaultDate?: string) => {
    const targetDate =
      defaultDate ||
      `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(Math.min(today.getDate(), daysInMonth)).padStart(2, '0')}`;
    setEditingPost(null);
    setFormTitle('');
    setFormPlannedDate(targetDate);
    setFormFormat('Reels');
    setFormTheme('');
    setFormGoal('');
    setFormStatus('Planejado');
    setFormScript('');
    setFormReferenceLinks('');
    setFormNotes('');
    setIsModalOpen(true);
  };

  // Open modal to edit an existing post
  const handleOpenEditModal = (post: EditorialPost) => {
    setEditingPost(post);
    setFormTitle(post.title);
    setFormPlannedDate(post.plannedDate);
    setFormFormat(post.format || 'Reels');
    setFormTheme(post.theme || '');
    setFormGoal(post.goal || '');
    setFormStatus(post.status || 'Planejado');
    setFormScript(post.scriptOrCaption || '');
    setFormReferenceLinks(post.referenceLinks || '');
    setFormNotes(post.notes || '');
    setIsModalOpen(true);
  };

  // Handle Save / Update
  const handleSavePost = async () => {
    if (!formTitle.trim()) {
      alert('Por favor, informe a Big Idea ou o título do conteúdo.');
      return;
    }
    if (!formPlannedDate) {
      alert('Por favor, informe a data planejada de publicação.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: Partial<EditorialPost> = {
        title: formTitle.trim(),
        plannedDate: formPlannedDate,
        format: formFormat,
        theme: formTheme.trim(),
        goal: formGoal.trim(),
        status: formStatus,
        scriptOrCaption: formScript.trim(),
        referenceLinks: formReferenceLinks.trim(),
        notes: formNotes.trim(),
      };

      if (editingPost) {
        await api.updateEditorialPost(editingPost.id, payload);
        setPosts((prev) =>
          prev.map((p) => (p.id === editingPost.id ? { ...p, ...payload, updatedAt: new Date().toISOString() } : p))
        );
        showNotification('Conteúdo editorial atualizado com sucesso!');
      } else {
        const newPost = await api.createEditorialPost(payload);
        setPosts((prev) => [newPost, ...prev]);
        showNotification('Conteúdo agendado com sucesso no seu calendário!');
      }

      setIsModalOpen(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar publicação.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Delete
  const handleDeletePost = async (id: string) => {
    if (!confirm('Deseja realmente remover esta publicação do seu calendário?')) return;
    try {
      await api.deleteEditorialPost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      if (editingPost?.id === id) {
        setIsModalOpen(false);
      }
      if (previewPost?.id === id) {
        setPreviewPost(null);
      }
      showNotification('Publicação removida com sucesso.');
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir publicação.');
    }
  };

  // Group posts by date for calendar view
  const postsByDate: Record<string, EditorialPost[]> = {};
  for (const post of posts) {
    if (post.plannedDate) {
      if (!postsByDate[post.plannedDate]) {
        postsByDate[post.plannedDate] = [];
      }
      postsByDate[post.plannedDate].push(post);
    }
  }

  // Filtered posts for list view
  const filteredPosts = posts
    .filter((post) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        (post.theme && post.theme.toLowerCase().includes(q)) ||
        (post.scriptOrCaption && post.scriptOrCaption.toLowerCase().includes(q)) ||
        (post.notes && post.notes.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'all' || post.status === statusFilter;
      const matchesFormat = formatFilter === 'all' || post.format === formatFilter;

      return matchesSearch && matchesStatus && matchesFormat;
    })
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));

  // Status badge styling helper
  const getStatusBadge = (status: EditorialStatus) => {
    switch (status) {
      case 'Ideia':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'Planejado':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Em produção':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Publicado':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Cancelado':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  // Format badge color helper
  const getFormatBadge = (fmt: string) => {
    switch (fmt) {
      case 'Reels':
        return 'bg-[#1e3f53]/10 text-[#1e3f53] border-[#1e3f53]/20';
      case 'Carrossel':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Stories':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Imagem estática':
        return 'bg-cyan-50 text-cyan-800 border-cyan-200';
      default:
        return 'bg-[#f1f1f1] text-[#1e3f53] border-[#1e3f53]/15';
    }
  };

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'}>
      {/* Top Banner & View Switcher */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
            Planejamento Individual · Marketing Literário
          </span>
          <h1 className="text-2xl font-bold text-[#1e3f53] tracking-tight">
            Meu Calendário Editorial
          </h1>
          <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl">
            Acompanhe e organize sua grade de postagens, ganchos e roteiros. Alterne livremente entre a visão mensal em calendário e a listagem organizada.
          </p>
        </div>

        {/* View Toggle and Actions */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Segmented View Mode Toggle */}
          <div className="inline-flex items-center p-1 bg-[#f1f1f1] rounded-xl border border-[#1e3f53]/15 shadow-xs">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-[#1e3f53] text-white shadow-xs'
                  : 'text-[#1e3f53]/70 hover:text-[#1e3f53]'
              }`}
              title="Exibir em formato de calendário mensal"
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Calendário</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#1e3f53] text-white shadow-xs'
                  : 'text-[#1e3f53]/70 hover:text-[#1e3f53]'
              }`}
              title="Exibir em formato de lista detalhada"
            >
              <ListIcon className="w-3.5 h-3.5" />
              <span>Lista</span>
            </button>
          </div>

          <button
            onClick={() => handleOpenCreateModal()}
            className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Publicação</span>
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
      {/* 1. VISUALIZAÇÃO EM CALENDÁRIO MENSAL */}
      {/* ======================================================== */}
      {viewMode === 'calendar' && (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 shadow-xs overflow-hidden">
          {/* Calendar Navigation Header */}
          <div className="px-6 py-4 border-b border-[#1e3f53]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-bold text-[#1e3f53] flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-[#1e3f53]" />
                <span>
                  {MONTH_NAMES[selectedMonth]} {selectedYear}
                </span>
              </h2>

              <button
                onClick={handleGoToToday}
                className="px-2.5 py-1 text-[11px] font-medium bg-[#f1f1f1] hover:bg-[#1e3f53]/10 text-[#1e3f53] rounded-lg border border-[#1e3f53]/15 transition-colors cursor-pointer"
              >
                Hoje
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#f1f1f1] p-1 rounded-xl border border-[#1e3f53]/15">
                <button
                  onClick={handlePrevMonth}
                  aria-label="Mês anterior"
                  className="p-1.5 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-white rounded-lg transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1 px-1">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    aria-label="Mês selecionado"
                    className="bg-transparent text-xs font-bold text-[#1e3f53] focus:outline-none cursor-pointer py-1"
                  >
                    {MONTH_NAMES.map((name, idx) => (
                      <option key={name} value={idx}>
                        {name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    aria-label="Ano selecionado"
                    className="bg-transparent text-xs font-bold text-[#1e3f53] focus:outline-none cursor-pointer py-1"
                  >
                    {[2024, 2025, 2026, 2027, 2028].map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleNextMonth}
                  aria-label="Próximo mês"
                  className="p-1.5 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-white rounded-lg transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <span className="text-xs text-[#1e3f53]/60 hidden sm:inline-block ml-2">
                {
                  posts.filter((p) =>
                    p.plannedDate?.startsWith(`${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`)
                  ).length
                }{' '}
                publicação(ões) no mês
              </span>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-[#1e3f53]/10 bg-[#f1f1f1]/60 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-2.5 text-xs font-bold uppercase tracking-wider text-[#1e3f53]/70">
                {wd}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[#1e3f53]/10">
            {/* Empty cells before month begins */}
            {Array.from({ length: startDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[110px] sm:min-h-[135px] bg-[#f1f1f1]/25 p-2" />
            ))}

            {/* Days of current month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const dayPosts = postsByDate[dateStr] || [];
              const isToday =
                today.getFullYear() === selectedYear &&
                today.getMonth() === selectedMonth &&
                today.getDate() === dayNum;

              return (
                <div
                  key={dateStr}
                  className={`min-h-[110px] sm:min-h-[135px] p-2 flex flex-col justify-between group transition-colors hover:bg-[#f1f1f1]/40 ${
                    isToday ? 'bg-amber-50/30' : 'bg-white'
                  }`}
                >
                  {/* Day Header */}
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                        isToday
                          ? 'bg-[#1e3f53] text-white shadow-xs'
                          : 'text-[#1e3f53] group-hover:bg-[#1e3f53]/10'
                      }`}
                    >
                      {dayNum}
                    </span>

                    <button
                      onClick={() => handleOpenCreateModal(dateStr)}
                      title={`Adicionar publicação no dia ${dayNum}`}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-[#1e3f53]/60 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Day Content Badges */}
                  <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[105px] pr-0.5 scrollbar-none">
                    {dayPosts.map((post) => (
                      <div
                        key={post.id}
                        onClick={() => handleOpenEditModal(post)}
                        className="p-1.5 rounded-lg border bg-white border-[#1e3f53]/15 hover:border-[#1e3f53]/50 shadow-2xs hover:shadow-xs transition-all cursor-pointer text-left group/item"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span
                            className={`text-[9px] font-semibold px-1.5 py-0.2 rounded border ${getFormatBadge(
                              post.format
                            )}`}
                          >
                            {post.format}
                          </span>
                          <span
                            className={`text-[9px] font-medium px-1.5 py-0.2 rounded border ${getStatusBadge(
                              post.status
                            )}`}
                          >
                            {post.status}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-[#1e3f53] line-clamp-2 leading-tight">
                          {post.title}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Click area to create on empty day */}
                  {dayPosts.length === 0 && (
                    <button
                      onClick={() => handleOpenCreateModal(dateStr)}
                      className="w-full py-1 text-[10px] text-center text-[#1e3f53]/40 hover:text-[#1e3f53] hover:bg-[#1e3f53]/5 rounded transition-colors cursor-pointer mt-auto"
                    >
                      + Planejar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. VISUALIZAÇÃO EM LISTA ORGANIZADA */}
      {/* ======================================================== */}
      {viewMode === 'list' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white p-4 rounded-2xl border border-[#1e3f53]/15 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#1e3f53]/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por Big Idea, tema ou roteiro..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-[#1e3f53]/60" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none cursor-pointer"
                >
                  <option value="all">Todos os Status</option>
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Format Filter */}
              <select
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value)}
                className="px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none cursor-pointer"
              >
                <option value="all">Todos os Formatos</option>
                {FORMAT_OPTIONS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>

              <span className="text-xs text-[#1e3f53]/60 ml-2">
                {filteredPosts.length} resultado(s)
              </span>
            </div>
          </div>

          {/* List Table / Cards */}
          {filteredPosts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center shadow-xs">
              <CalendarIcon className="w-12 h-12 text-[#1e3f53]/30 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-[#1e3f53]">Nenhuma publicação encontrada</h3>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                {posts.length === 0
                  ? 'Você ainda não possui publicações cadastradas. Comece planejando sua primeira ideia!'
                  : 'Nenhuma publicação corresponde aos filtros selecionados. Tente ajustar a busca.'}
              </p>
              <button
                onClick={() => handleOpenCreateModal()}
                className="mt-4 px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] cursor-pointer"
              >
                + Planejar Nova Publicação
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f1f1f1]/70 border-b border-[#1e3f53]/10 text-[11px] font-semibold text-[#1e3f53] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Data</th>
                      <th className="py-3 px-4">Big Idea / Título</th>
                      <th className="py-3 px-4">Formato</th>
                      <th className="py-3 px-4">Tema / Linha</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-center">Ref. Externa</th>
                      <th className="py-3 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e3f53]/10">
                    {filteredPosts.map((post) => (
                      <tr
                        key={post.id}
                        className="hover:bg-[#f1f1f1]/40 transition-colors group cursor-pointer"
                        onClick={() => handleOpenEditModal(post)}
                      >
                        {/* Planned Date */}
                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#1e3f53] whitespace-nowrap font-medium">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#1e3f53]/50" />
                            <span>{post.plannedDate}</span>
                          </div>
                        </td>

                        {/* Title / Big Idea */}
                        <td className="py-3.5 px-4">
                          <div className="max-w-md">
                            <span className="font-semibold text-[#1e3f53] block text-xs">
                              {post.title}
                            </span>
                            {post.scriptOrCaption && (
                              <span className="text-[11px] text-[#1e3f53]/70 line-clamp-1 mt-0.5">
                                {post.scriptOrCaption}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Format */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${getFormatBadge(
                              post.format
                            )}`}
                          >
                            {post.format}
                          </span>
                        </td>

                        {/* Theme */}
                        <td className="py-3.5 px-4 text-[#1e3f53]/80 max-w-[140px] truncate">
                          {post.theme || '—'}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${getStatusBadge(
                              post.status
                            )}`}
                          >
                            {post.status}
                          </span>
                        </td>

                        {/* External Reference Link */}
                        <td
                          className="py-3.5 px-4 text-center whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {post.referenceLinks ? (
                            <a
                              href={post.referenceLinks}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[#1e3f53] font-medium hover:underline bg-[#1e3f53]/5 hover:bg-[#1e3f53]/10 px-2 py-1 rounded-lg border border-[#1e3f53]/15"
                            >
                              <ExternalLink className="w-3 h-3 text-[#1e3f53]" />
                              <span>Abrir post</span>
                            </a>
                          ) : (
                            <span className="text-[#1e3f53]/40 text-[11px]">—</span>
                          )}
                        </td>

                        {/* Actions */}
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEditModal(post)}
                              className="p-1.5 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-lg transition-colors cursor-pointer"
                              title="Editar publicação"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="p-1.5 text-[#1e3f53]/50 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                              title="Excluir publicação"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. MODAL DE CADASTRO / EDIÇÃO DE PUBLICAÇÃO */}
      {/* ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-2xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#1e3f53]" />
                <h3 className="text-sm font-bold text-[#1e3f53] uppercase tracking-wide">
                  {editingPost ? 'Editar Publicação Editorial' : 'Planejar Nova Publicação'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {/* Big Idea / Title */}
              <div>
                <label className="block text-xs font-bold text-[#1e3f53] mb-1">
                  Big Idea / Gancho Central da Publicação *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: 3 Erros imperdoáveis ao construir diálogos de suspense"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                />
              </div>

              {/* Date & Format & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                    Data Planejada *
                  </label>
                  <input
                    type="date"
                    required
                    value={formPlannedDate}
                    onChange={(e) => setFormPlannedDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                    Formato *
                  </label>
                  <select
                    value={formFormat}
                    onChange={(e) => setFormFormat(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53] cursor-pointer"
                  >
                    {FORMAT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                    Status do Conteúdo *
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as EditorialStatus)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53] cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Theme & Goal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                    Linha Editorial / Tema
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Processo Criativo, Bastidores, Divulgação, Pré-venda"
                    value={formTheme}
                    onChange={(e) => setFormTheme(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                    Objetivo Estratégico / Funil
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: TOFU - Atração de leitores de ficção"
                    value={formGoal}
                    onChange={(e) => setFormGoal(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                  />
                </div>
              </div>

              {/* Script / Caption */}
              <div>
                <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                  Roteiro Completo / Legenda da Postagem
                </label>
                <textarea
                  rows={4}
                  placeholder="Escreva aqui o passo a passo dos slides do carrossel, fala do Reels ou texto de apoio..."
                  value={formScript}
                  onChange={(e) => setFormScript(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                />
              </div>

              {/* External Reference Link */}
              <div>
                <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                  Link de Referência Externa (Instagram ou inspiração)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="https://www.instagram.com/p/..."
                    value={formReferenceLinks}
                    onChange={(e) => setFormReferenceLinks(e.target.value)}
                    className="flex-1 px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                  />
                  {formReferenceLinks && (
                    <a
                      href={formReferenceLinks}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-[#1e3f53]/10 hover:bg-[#1e3f53]/20 text-[#1e3f53] rounded-xl text-xs flex items-center gap-1 font-medium transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Testar link</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Strategic Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                  Observações e Diretrizes Estratégicas
                </label>
                <input
                  type="text"
                  placeholder="Ex.: Usar áudio em alta e fixar link na bio logo após a postagem"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:border-[#1e3f53]"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-4 border-t border-[#1e3f53]/10 flex items-center justify-between">
              {editingPost ? (
                <button
                  type="button"
                  onClick={() => handleDeletePost(editingPost.id)}
                  className="px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir Publicação</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSavePost}
                  className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <span>Salvando...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{editingPost ? 'Salvar Alterações' : 'Salvar Publicação'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
