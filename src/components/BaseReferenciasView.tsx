import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { ContentReference, ReferenceAudience } from '../types/index.ts';
import {
  BookOpen,
  Search,
  ExternalLink,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  Filter,
  Users,
  Film,
} from 'lucide-react';

interface BaseReferenciasViewProps {
  embedded?: boolean;
}

const FORMAT_LIST = [
  'Todos',
  'Reels',
  'Carrossel',
  'Imagem estática',
  'Stories',
  'Vídeo longo',
  'Post de texto',
];

const AUDIENCE_OPTIONS: ReferenceAudience[] = ['Escritores', 'Ilustradores', 'Ambos'];

export function BaseReferenciasView({ embedded = false }: BaseReferenciasViewProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [references, setReferences] = useState<ContentReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('Todos');
  const [audienceFilter, setAudienceFilter] = useState<string>('Todos');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRef, setEditingRef] = useState<ContentReference | null>(null);

  // Form Fields
  const [formUrl, setFormUrl] = useState('');
  const [formFormat, setFormFormat] = useState('Reels');
  const [formAudience, setFormAudience] = useState<ReferenceAudience>('Ambos');
  const [formDescription, setFormDescription] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const showNotification = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const loadReferences = async () => {
    try {
      setLoading(true);
      const data = await api.getContentReferences();
      setReferences(data);
    } catch (err) {
      console.error('Erro ao carregar referências:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReferences();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingRef(null);
    setFormUrl('');
    setFormFormat('Reels');
    setFormAudience('Ambos');
    setFormDescription('');
    setFormTitle('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (ref: ContentReference) => {
    setEditingRef(ref);
    setFormUrl(ref.url);
    setFormFormat(ref.format || 'Reels');
    setFormAudience(ref.targetAudience || 'Ambos');
    setFormDescription(ref.description || '');
    setFormTitle(ref.title || '');
    setIsModalOpen(true);
  };

  const handleSaveReference = async () => {
    if (!formUrl.trim()) {
      alert('Por favor, informe o link externo da publicação.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingRef) {
        await api.updateContentReference(editingRef.id, {
          url: formUrl.trim(),
          format: formFormat,
          targetAudience: formAudience,
          description: formDescription.trim(),
          title: formTitle.trim() || undefined,
        });
        showNotification('Referência atualizada com sucesso!');
      } else {
        await api.createContentReference({
          url: formUrl.trim(),
          format: formFormat,
          targetAudience: formAudience,
          description: formDescription.trim(),
          title: formTitle.trim() || undefined,
        });
        showNotification('Nova referência adicionada à base!');
      }
      setIsModalOpen(false);
      await loadReferences();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar referência.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteReference = async (id: string) => {
    if (!confirm('Deseja realmente excluir esta referência da base?')) return;
    try {
      await api.deleteContentReference(id);
      showNotification('Referência excluída.');
      await loadReferences();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir referência.');
    }
  };

  // Filtered List
  const filteredReferences = references.filter((r) => {
    const matchesSearch =
      r.url.toLowerCase().includes(search.toLowerCase()) ||
      (r.description && r.description.toLowerCase().includes(search.toLowerCase())) ||
      (r.title && r.title.toLowerCase().includes(search.toLowerCase())) ||
      (r.notes && r.notes.toLowerCase().includes(search.toLowerCase()));

    const matchesFormat = formatFilter === 'Todos' || r.format === formatFilter;
    const matchesAudience = audienceFilter === 'Todos' || r.targetAudience === audienceFilter;

    return matchesSearch && matchesFormat && matchesAudience;
  });

  return (
    <div className={embedded ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'}>
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
            Repositório de Inspiração · Conteúdos Estratégicos
          </span>
          <h1 className="text-2xl font-bold text-[#1e3f53]">
            Base de Referências
          </h1>
          <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl">
            Banco organizado de publicações reais, formatos criativos e postagens de sucesso no Instagram para inspirar a produção de conteúdo dos escritores e ilustradores mentorados.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar Referência</span>
          </button>
        )}
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1e3f53]/50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por descrição, link ou tema..."
            className="w-full pl-9 pr-3.5 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Format Filter */}
          <div className="flex items-center gap-1.5 bg-[#f1f1f1] px-3 py-1.5 rounded-xl border border-[#1e3f53]/15">
            <span className="text-[#1e3f53]/70 font-semibold text-[11px]">Formato:</span>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="bg-transparent font-medium text-[#1e3f53] focus:outline-none cursor-pointer"
            >
              {FORMAT_LIST.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          {/* Audience Filter */}
          <div className="flex items-center gap-1.5 bg-[#f1f1f1] px-3 py-1.5 rounded-xl border border-[#1e3f53]/15">
            <span className="text-[#1e3f53]/70 font-semibold text-[11px]">Público:</span>
            <select
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value)}
              className="bg-transparent font-medium text-[#1e3f53] focus:outline-none cursor-pointer"
            >
              <option value="Todos">Todos</option>
              <option value="Escritores">Escritores</option>
              <option value="Ilustradores">Ilustradores</option>
              <option value="Ambos">Ambos</option>
            </select>
          </div>
        </div>
      </div>

      {/* References Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center text-xs text-[#1e3f53]/60">
          Carregando base de referências...
        </div>
      ) : filteredReferences.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-[#1e3f53]/40 mx-auto" />
          <h3 className="text-sm font-bold text-[#1e3f53]">Nenhuma referência encontrada</h3>
          <p className="text-xs text-[#1e3f53]/70 max-w-sm mx-auto">
            {search || formatFilter !== 'Todos' || audienceFilter !== 'Todos'
              ? 'Tente ajustar os filtros ou o termo de busca.'
              : 'Ainda não há referências cadastradas na base.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReferences.map((ref) => (
            <div
              key={ref.id}
              className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 flex flex-col justify-between hover:border-[#1e3f53]/35 hover:shadow-xs transition-all space-y-4"
            >
              <div className="space-y-3">
                {/* Badges: Format & Audience */}
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 bg-[#1e3f53]/10 text-[#1e3f53] rounded-lg text-[10px] font-bold uppercase tracking-wider">
                    {ref.format || 'Reels'}
                  </span>

                  <span className="px-2 py-0.5 bg-[#f1f1f1] border border-[#1e3f53]/15 rounded-md text-[10px] text-[#1e3f53]/80 font-semibold">
                    {ref.targetAudience || 'Ambos'}
                  </span>
                </div>

                {/* Title or Description */}
                <div>
                  <h3 className="text-xs font-bold text-[#1e3f53] leading-snug line-clamp-2">
                    {ref.title || ref.description || 'Publicação de referência'}
                  </h3>
                  {ref.description && ref.title && (
                    <p className="text-xs text-[#1e3f53]/75 mt-1 line-clamp-3 leading-relaxed">
                      {ref.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons & Link */}
              <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between gap-2">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>Acessar Publicação</span>
                </a>

                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(ref)}
                      title="Editar referência"
                      className="p-1.5 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteReference(ref.id)}
                      title="Excluir referência"
                      className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADICIONAR / EDITAR REFERÊNCIA */}
      {/* ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <div>
                <h3 className="text-base font-bold text-[#1e3f53]">
                  {editingRef ? 'Editar Referência' : 'Cadastrar Nova Referência'}
                </h3>
                <p className="text-xs text-[#1e3f53]/70">
                  Adicione publicações inspiradoras para enriquecer a base dos mentorados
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
              {/* Link externo */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Link Externo da Publicação (Instagram / Web) <span className="text-red-500">*</span>
                </label>
                <input
                  type="url"
                  required
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://www.instagram.com/p/... ou https://www.instagram.com/reel/..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                />
              </div>

              {/* Formato e Público Indicado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Formato da Referência <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formFormat}
                    onChange={(e) => setFormFormat(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    <option value="Reels">Reels</option>
                    <option value="Carrossel">Carrossel</option>
                    <option value="Imagem estática">Imagem estática</option>
                    <option value="Stories">Stories</option>
                    <option value="Vídeo longo">Vídeo longo</option>
                    <option value="Post de texto">Post de texto</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Público Indicado <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formAudience}
                    onChange={(e) => setFormAudience(e.target.value as ReferenceAudience)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    <option value="Escritores">Escritores</option>
                    <option value="Ilustradores">Ilustradores</option>
                    <option value="Ambos">Ambos (Escritores e Ilustradores)</option>
                  </select>
                </div>
              </div>

              {/* Título opcional */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Título Breve ou Assunto (Opcional)
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Estrutura de Carrossel Narrativo sobre Rotina Literária"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                />
              </div>

              {/* Descrição ou Observações Opcionais */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Descrição ou Observações Opcionais
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Explique por que esta referência é relevante, quais elementos de design, gancho ou copy se destacam..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53] leading-relaxed"
                />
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
                onClick={handleSaveReference}
                disabled={isSaving}
                className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Salvando...' : editingRef ? 'Atualizar Referência' : 'Salvar Referência'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
