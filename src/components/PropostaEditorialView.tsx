import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { EditorialProposal, ContentReference, FunnelStage } from '../types/index.ts';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle2,
  BookmarkPlus,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

interface PropostaEditorialViewProps {
  embedded?: boolean;
}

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
  'Post de texto',
];

export function PropostaEditorialView({ embedded = false }: PropostaEditorialViewProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const today = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth()); // 0-indexed

  const [proposals, setProposals] = useState<EditorialProposal[]>([]);
  const [references, setReferences] = useState<ContentReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Proposal modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProposal, setEditingProposal] = useState<EditorialProposal | null>(null);
  const [modalDate, setModalDate] = useState('');

  // Form fields
  const [formBigIdea, setFormBigIdea] = useState('');
  const [formFormat, setFormFormat] = useState('Reels');
  const [formFunnelStage, setFormFunnelStage] = useState<FunnelStage>('TOFU');
  const [formExternalRefUrl, setFormExternalRefUrl] = useState('');
  const [formSelectedRefId, setFormSelectedRefId] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Detail view modal (mainly for mentees or quick preview)
  const [detailProposal, setDetailProposal] = useState<EditorialProposal | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const showNotification = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [prpData, refData] = await Promise.all([
        api.getEditorialProposals(),
        api.getContentReferences(),
      ]);
      setProposals(prpData);
      setReferences(refData);
    } catch (err) {
      console.error('Erro ao carregar propostas editoriais:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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

  // Open modal to create proposal on a specific day
  const handleOpenCreateModal = (day: number) => {
    if (!isAdmin) return;
    const formattedDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setEditingProposal(null);
    setModalDate(formattedDate);
    setFormBigIdea('');
    setFormFormat('Reels');
    setFormFunnelStage('TOFU');
    setFormExternalRefUrl('');
    setFormSelectedRefId('');
    setFormNotes('');
    setIsModalOpen(true);
  };

  // Open modal to edit existing proposal
  const handleOpenEditModal = (proposal: EditorialProposal) => {
    if (!isAdmin) {
      setDetailProposal(proposal);
      return;
    }
    setEditingProposal(proposal);
    setModalDate(proposal.suggestedDate);
    setFormBigIdea(proposal.bigIdea || proposal.title);
    setFormFormat(proposal.format || 'Reels');
    setFormFunnelStage(proposal.funnelStage || 'TOFU');
    setFormExternalRefUrl(proposal.externalRefUrl || '');
    setFormSelectedRefId(proposal.referenceId || '');
    setFormNotes(proposal.notes || '');
    setIsModalOpen(true);
  };

  // When an existing reference is picked in the modal dropdown
  const handleSelectExistingReference = (refId: string) => {
    setFormSelectedRefId(refId);
    if (!refId) return;
    const chosen = references.find((r) => r.id === refId);
    if (chosen) {
      setFormExternalRefUrl(chosen.url);
      if (chosen.format) {
        setFormFormat(chosen.format);
      }
    }
  };

  // Save Proposal
  const handleSaveProposal = async () => {
    if (!formBigIdea.trim()) {
      alert('Por favor, informe a Big Idea da proposta.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingProposal) {
        await api.updateEditorialProposal(editingProposal.id, {
          bigIdea: formBigIdea.trim(),
          suggestedDate: modalDate,
          format: formFormat,
          funnelStage: formFunnelStage,
          externalRefUrl: formExternalRefUrl.trim() || undefined,
          referenceId: formSelectedRefId || undefined,
          notes: formNotes.trim() || undefined,
        });
        showNotification('Proposta de conteúdo atualizada com sucesso!');
      } else {
        await api.createEditorialProposal({
          bigIdea: formBigIdea.trim(),
          suggestedDate: modalDate,
          format: formFormat,
          funnelStage: formFunnelStage,
          externalRefUrl: formExternalRefUrl.trim() || undefined,
          referenceId: formSelectedRefId || undefined,
          notes: formNotes.trim() || undefined,
        });
        showNotification('Proposta de conteúdo salva no calendário!');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar proposta editorial.');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Proposal
  const handleDeleteProposal = async (id: string) => {
    if (!confirm('Deseja realmente excluir esta proposta de conteúdo?')) return;
    try {
      await api.deleteEditorialProposal(id);
      showNotification('Proposta excluída.');
      if (detailProposal?.id === id) setDetailProposal(null);
      if (isModalOpen && editingProposal?.id === id) setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir proposta.');
    }
  };

  // Import to mentee's individual calendar
  const handleImportProposal = async (proposal: EditorialProposal) => {
    setIsImporting(true);
    try {
      await api.importEditorialProposal(proposal.id);
      showNotification('Proposta importada para o seu calendário pessoal!');
      setDetailProposal(null);
    } catch (err: any) {
      alert(err.message || 'Erro ao importar proposta.');
    } finally {
      setIsImporting(false);
    }
  };

  // Group proposals by date (YYYY-MM-DD)
  const proposalsByDate: Record<string, EditorialProposal[]> = {};
  for (const p of proposals) {
    if (p.suggestedDate) {
      if (!proposalsByDate[p.suggestedDate]) {
        proposalsByDate[p.suggestedDate] = [];
      }
      proposalsByDate[p.suggestedDate].push(p);
    }
  }

  // Get funnel badge style
  const getFunnelBadge = (stage: FunnelStage) => {
    switch (stage) {
      case 'TOFU':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'MOFU':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'BOFU':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'}>
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
            Planejamento Estratégico · Marketing Literário
          </span>
          <h1 className="text-2xl font-bold text-[#1e3f53]">
            Proposta de Calendário Editorial
          </h1>
          <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl">
            {isAdmin
              ? 'Calendário mensal de propostas estratégicas criadas pela equipe para orientar as publicações dos mentorados. Clique em qualquer data para adicionar uma Big Idea.'
              : 'Sugestões mensais de conteúdo preparadas pela equipe da GC Estratégias Literárias. Você pode visualizar os direcionamentos e importar propostas para o seu calendário individual.'}
          </p>
        </div>

        {/* Month and Year Selectors */}
        <div className="flex items-center gap-2 bg-[#f1f1f1] p-1.5 rounded-xl border border-[#1e3f53]/15 self-start sm:self-auto">
          <button
            onClick={handlePrevMonth}
            aria-label="Mês anterior"
            className="p-1.5 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-white rounded-lg transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 px-2">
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
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Interactive Monthly Calendar Grid */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 shadow-xs overflow-hidden">
        {/* Month Summary Bar */}
        <div className="px-6 py-4 border-b border-[#1e3f53]/10 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1e3f53] flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#1e3f53]" />
            <span>
              {MONTH_NAMES[selectedMonth]} {selectedYear}
            </span>
          </h2>
          <span className="text-xs text-[#1e3f53]/60">
            {proposals.filter((p) => p.suggestedDate?.startsWith(`${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`)).length} proposta(s) cadastrada(s) neste mês
          </span>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 border-b border-[#1e3f53]/10 bg-[#f1f1f1]/60 text-center">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-2.5 text-xs font-bold uppercase tracking-wider text-[#1e3f53]/70">
              {wd}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[#1e3f53]/10">
          {/* Empty cells before month starts */}
          {Array.from({ length: startDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[110px] sm:min-h-[130px] bg-[#f1f1f1]/25 p-2" />
          ))}

          {/* Month day cells */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const dayProposals = proposalsByDate[dateStr] || [];
            const isToday =
              today.getFullYear() === selectedYear &&
              today.getMonth() === selectedMonth &&
              today.getDate() === dayNum;

            return (
              <div
                key={`day-${dayNum}`}
                className={`min-h-[110px] sm:min-h-[130px] p-2 sm:p-2.5 flex flex-col justify-between transition-colors relative group ${
                  isToday ? 'bg-[#1e3f53]/5' : 'hover:bg-[#f1f1f1]/40'
                }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                      isToday
                        ? 'bg-[#1e3f53] text-white shadow-xs'
                        : 'text-[#1e3f53]'
                    }`}
                  >
                    {dayNum}
                  </span>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleOpenCreateModal(dayNum)}
                      title={`Adicionar proposta para ${dayNum}/${selectedMonth + 1}`}
                      className="opacity-0 group-hover:opacity-100 p-1 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-md transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Day Proposals Cards */}
                <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[130px] pr-0.5">
                  {dayProposals.map((prp) => (
                    <div
                      key={prp.id}
                      onClick={() => handleOpenEditModal(prp)}
                      className="p-1.5 bg-white hover:bg-[#1e3f53]/5 border border-[#1e3f53]/20 rounded-lg shadow-2xs text-[11px] leading-tight cursor-pointer transition-all group/item"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className={`px-1 py-0.2 rounded border text-[9px] font-bold ${getFunnelBadge(prp.funnelStage)}`}>
                          {prp.funnelStage}
                        </span>
                        <span className="text-[9px] text-[#1e3f53]/70 font-semibold truncate">
                          {prp.format}
                        </span>
                      </div>

                      <p className="font-semibold text-[#1e3f53] line-clamp-2">
                        {prp.bigIdea || prp.title}
                      </p>

                      {prp.externalRefUrl && (
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-[#1e3f53]/70 hover:text-[#1e3f53]">
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">Instagram</span>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Quick Click area to add for admin if empty */}
                  {dayProposals.length === 0 && isAdmin && (
                    <button
                      type="button"
                      onClick={() => handleOpenCreateModal(dayNum)}
                      className="w-full h-full min-h-[50px] border border-dashed border-transparent hover:border-[#1e3f53]/20 rounded-lg flex items-center justify-center text-[10px] text-[#1e3f53]/40 hover:text-[#1e3f53]/80 transition-colors cursor-pointer"
                    >
                      <span className="opacity-0 group-hover:opacity-100">+ Proposta</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL: CADASTRO / EDIÇÃO DE PROPOSTA DE CONTEÚDO */}
      {/* ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative my-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <div>
                <h3 className="text-base font-bold text-[#1e3f53]">
                  {editingProposal ? 'Editar Proposta de Conteúdo' : 'Nova Proposta de Conteúdo'}
                </h3>
                <p className="text-xs text-[#1e3f53]/70">
                  Data selecionada: <strong>{modalDate.split('-').reverse().join('/')}</strong>
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Data da proposta */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Data da Publicação Sugerida <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={modalDate}
                  onChange={(e) => setModalDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  required
                />
              </div>

              {/* Big Idea */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Big Idea (Ideia central ou proposta do conteúdo) <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={formBigIdea}
                  onChange={(e) => setFormBigIdea(e.target.value)}
                  placeholder="Ex.: Como superar o medo da primeira frase: 3 técnicas que autores consagrados utilizam no início de suas obras."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53] leading-relaxed"
                  required
                />
              </div>

              {/* Formato e Momento do Funil */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Formato da Publicação <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formFormat}
                    onChange={(e) => setFormFormat(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    {FORMAT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Momento do Funil <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formFunnelStage}
                    onChange={(e) => setFormFunnelStage(e.target.value as FunnelStage)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    <option value="TOFU">TOFU (Topo de Funil · Atração e Descoberta)</option>
                    <option value="MOFU">MOFU (Meio de Funil · Conexão e Consideração)</option>
                    <option value="BOFU">BOFU (Fundo de Funil · Conversão e Venda)</option>
                  </select>
                </div>
              </div>

              {/* Two-Way Reference Integration */}
              <div className="bg-[#f1f1f1]/60 p-3.5 rounded-xl border border-[#1e3f53]/15 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#1e3f53] flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-[#1e3f53]" />
                    Referência Externa (Instagram)
                  </span>
                  <span className="text-[10px] text-[#1e3f53]/60">Sincronização bidirecional</span>
                </div>

                {/* Option 1: Pick from existing references */}
                {references.length > 0 && (
                  <div>
                    <label className="block text-[11px] text-[#1e3f53]/80 mb-1">
                      Selecionar da Base de Referências existente:
                    </label>
                    <select
                      value={formSelectedRefId}
                      onChange={(e) => handleSelectExistingReference(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#1e3f53]/20 rounded-lg text-xs text-[#1e3f53]"
                    >
                      <option value="">-- Inserir novo link abaixo ou escolher existente --</option>
                      {references.map((r) => (
                        <option key={r.id} value={r.id}>
                          [{r.format}] {r.title || r.url} ({r.targetAudience})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Option 2: Enter direct URL */}
                <div>
                  <label className="block text-[11px] text-[#1e3f53]/80 mb-1">
                    Link da Publicação no Instagram:
                  </label>
                  <input
                    type="url"
                    value={formExternalRefUrl}
                    onChange={(e) => {
                      setFormExternalRefUrl(e.target.value);
                      setFormSelectedRefId('');
                    }}
                    placeholder="https://www.instagram.com/p/... ou /reel/..."
                    className="w-full px-3 py-2 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                  <p className="text-[10px] text-[#1e3f53]/60 mt-1">
                    Links cadastrados aqui entram automaticamente na Base de Referências, sem duplicidades.
                  </p>
                </div>
              </div>

              {/* Observações opcionais */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Observações e Diretrizes Estratégicas (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Orientações de gravação, gancho inicial, áudio recomendado ou chamada para ação (CTA)..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between">
              {editingProposal ? (
                <button
                  type="button"
                  onClick={() => handleDeleteProposal(editingProposal.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-2 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#1e3f53]/20 text-[#1e3f53] text-xs font-medium rounded-xl hover:bg-[#1e3f53]/5 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveProposal}
                  disabled={isSaving}
                  className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Salvando...' : 'Salvar Proposta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: DETALHES DA PROPOSTA (MENTORADO / VISUALIZAÇÃO) */}
      {/* ======================================================== */}
      {detailProposal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <div>
                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getFunnelBadge(detailProposal.funnelStage)}`}>
                  {detailProposal.funnelStage} · {detailProposal.format}
                </span>
                <p className="text-xs text-[#1e3f53]/70 mt-1">
                  Data sugerida: <strong>{detailProposal.suggestedDate.split('-').reverse().join('/')}</strong>
                </p>
              </div>
              <button
                onClick={() => setDetailProposal(null)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#1e3f53]">
              <div>
                <span className="font-bold text-[11px] uppercase tracking-wider block text-[#1e3f53]/70 mb-1">
                  Big Idea
                </span>
                <p className="p-3 bg-[#f1f1f1]/60 rounded-xl border border-[#1e3f53]/15 leading-relaxed font-medium">
                  {detailProposal.bigIdea || detailProposal.title}
                </p>
              </div>

              {detailProposal.notes && (
                <div>
                  <span className="font-bold text-[11px] uppercase tracking-wider block text-[#1e3f53]/70 mb-1">
                    Diretrizes da Equipe
                  </span>
                  <p className="p-3 bg-white rounded-xl border border-[#1e3f53]/15 leading-relaxed">
                    {detailProposal.notes}
                  </p>
                </div>
              )}

              {detailProposal.externalRefUrl && (
                <div>
                  <span className="font-bold text-[11px] uppercase tracking-wider block text-[#1e3f53]/70 mb-1">
                    Referência Externa
                  </span>
                  <a
                    href={detailProposal.externalRefUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl border border-emerald-200 transition-colors font-medium"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir publicação de referência no Instagram</span>
                  </a>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setDetailProposal(null)}
                className="px-4 py-2 border border-[#1e3f53]/20 text-[#1e3f53] text-xs font-medium rounded-xl hover:bg-[#1e3f53]/5 transition-colors cursor-pointer"
              >
                Fechar
              </button>

              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => handleImportProposal(detailProposal)}
                  disabled={isImporting}
                  className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>{isImporting ? 'Importando...' : 'Importar para Meu Calendário'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
