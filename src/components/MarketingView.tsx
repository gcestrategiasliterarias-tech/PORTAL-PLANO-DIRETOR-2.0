import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type {
  BrandManual,
  EditorialProposal,
  EditorialPost,
  ContentReference,
  IdeaItem,
  EditorialStatus,
} from '../types/index.ts';
import {
  Sparkles,
  Calendar as CalendarIcon,
  BookOpen,
  Lightbulb,
  ExternalLink,
  Plus,
  Trash2,
  Copy,
  Search,
  CheckCircle2,
  List,
  Grid,
  FileCheck,
} from 'lucide-react';
import { PropostaEditorialView } from './PropostaEditorialView.tsx';
import { BaseReferenciasView } from './BaseReferenciasView.tsx';
import { MeuCalendarioEditorial } from './MeuCalendarioEditorial.tsx';

interface MarketingViewProps {
  initialSubTab?: 'manual' | 'proposta' | 'calendario' | 'referencias' | 'ideias' | 'ia_editorial';
}

export function MarketingView({ initialSubTab }: MarketingViewProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [activeSubTab, setActiveSubTab] = useState<
    'manual' | 'proposta' | 'calendario' | 'referencias' | 'ideias' | 'ia_editorial'
  >(initialSubTab || 'calendario');

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Manual de Marca
  const [manual, setManual] = useState<BrandManual | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [isEditingManual, setIsEditingManual] = useState(false);

  // Propostas de Calendário (Equipe)
  const [proposals, setProposals] = useState<EditorialProposal[]>([]);
  const [showAddProposal, setShowAddProposal] = useState(false);
  const [prpTitle, setPrpTitle] = useState('');
  const [prpDate, setPrpDate] = useState('');
  const [prpTheme, setPrpTheme] = useState('');
  const [prpFormat, setPrpFormat] = useState('Reels');
  const [prpGoal, setPrpGoal] = useState('');
  const [prpGuidelines, setPrpGuidelines] = useState('');

  // Banco de Referências
  const [references, setReferences] = useState<ContentReference[]>([]);
  const [refSearch, setRefSearch] = useState('');
  const [refCategoryFilter, setRefCategoryFilter] = useState('all');
  const [showAddRef, setShowAddRef] = useState(false);
  const [newRefTitle, setNewRefTitle] = useState('');
  const [newRefUrl, setNewRefUrl] = useState('');
  const [newRefPlatform, setNewRefPlatform] = useState('Instagram');
  const [newRefCategory, setNewRefCategory] = useState('Geral');
  const [newRefFormat, setNewRefFormat] = useState('Reels');
  const [newRefDesc, setNewRefDesc] = useState('');
  const [newRefTags, setNewRefTags] = useState('');

  // Bloco de Ideias
  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [ideaText, setIdeaText] = useState('');
  const [ideaTags, setIdeaTags] = useState('');
  const [ideaSearch, setIdeaSearch] = useState('');

  // IA Editorial
  const [aiAction, setAiAction] = useState<
    'suggest_ideas' | 'develop_idea' | 'script_reels' | 'structure_carousel' | 'sequence_stories' | 'check_coherence' | 'detect_repetition'
  >('suggest_ideas');
  const [aiPromptIdea, setAiPromptIdea] = useState('');
  const [aiTheme, setAiTheme] = useState('');
  const [aiGoal, setAiGoal] = useState('');
  const [aiFormat, setAiFormat] = useState('Reels');
  const [aiIncludeBrand, setAiIncludeBrand] = useState(true);
  const [aiResult, setAiResult] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const [feedback, setFeedback] = useState('');

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  useEffect(() => {
    async function loadMarketingData() {
      try {
        const [manualData, proposalsData, refData, ideasData] = await Promise.all([
          api.getBrandManual(),
          api.getEditorialProposals(),
          api.getContentReferences(),
          api.getIdeas(),
        ]);
        setManual(manualData);
        if (manualData) {
          setManualTitle(manualData.title);
          setManualDesc(manualData.description);
          setManualUrl(manualData.externalUrl || manualData.fileUrl || '');
        }
        setProposals(proposalsData);
        setReferences(refData);
        setIdeas(ideasData);
      } catch (err) {
        console.error('Erro ao carregar dados de marketing:', err);
      }
    }
    loadMarketingData();
  }, []);

  // Save Brand Manual (Admin only)
  const handleSaveManual = async () => {
    if (!manualTitle) return;
    try {
      const res = await api.saveBrandManual({
        userId: user!.id,
        title: manualTitle,
        description: manualDesc,
        externalUrl: manualUrl,
      });
      setManual(res.manual);
      setIsEditingManual(false);
      showNotice('Manual de marca salvo com sucesso!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Add Idea to Bloco de Ideias
  const handleAddIdea = async () => {
    if (!ideaText.trim()) return;
    try {
      const tags = ideaTags.split(',').map((t) => t.trim()).filter(Boolean);
      const newIdea = await api.createIdea({
        text: ideaText.trim(),
        tags,
      });
      setIdeas([newIdea, ...ideas]);
      setIdeaText('');
      setIdeaTags('');
      showNotice('Ideia anotada com sucesso!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Convert Idea into Calendar Post
  const handleConvertIdeaToPost = async (idea: IdeaItem) => {
    try {
      await api.createEditorialPost({
        title: idea.text.slice(0, 100),
        plannedDate: new Date().toISOString().split('T')[0],
        format: 'Reels',
        theme: idea.tags.join(', '),
        status: 'Ideia',
        scriptOrCaption: idea.text,
      });
      showNotice('Ideia enviada para o seu Calendário Editorial!');
      setActiveSubTab('calendario');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Call Editorial AI
  const handleRunAI = async () => {
    setIsAiLoading(true);
    setAiResult('');
    try {
      const res = await api.callEditorialAI({
        action: aiAction,
        ideaText: aiPromptIdea,
        theme: aiTheme,
        format: aiFormat,
        strategicGoal: aiGoal,
        includeBrandManual: aiIncludeBrand,
      });
      setAiResult(res.result);
    } catch (err: any) {
      setAiResult(`Erro ao chamar IA: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Save AI suggestion to ideas
  const handleSaveAISuggestionToIdeas = async () => {
    if (!aiResult) return;
    try {
      const newIdea = await api.createIdea({
        text: aiResult.slice(0, 500),
        tags: ['gerado_por_ia', aiAction],
        notes: 'Gerado pela IA Editorial do Plano Diretor',
      });
      setIdeas([newIdea, ...ideas]);
      showNotice('Sugestão da IA salva no teu Bloco de Ideias!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Filtered references
  const filteredReferences = references.filter((r) => {
    const matchesSearch =
      (r.title?.toLowerCase() || '').includes(refSearch.toLowerCase()) ||
      (r.description?.toLowerCase() || '').includes(refSearch.toLowerCase()) ||
      (r.tags?.some((t) => t.toLowerCase().includes(refSearch.toLowerCase())) ?? false);
    const matchesCategory = refCategoryFilter === 'all' || r.category === refCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e3f53]/15 pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#1e3f53] tracking-tight">Área de Marketing Literário</h1>
          <p className="text-xs text-[#1e3f53]/70 mt-1">
            Planejamento estratégico, manual de marca, referências, banco de ideias e IA Editorial
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#1e3f53]/15 overflow-x-auto self-start">
          <button
            onClick={() => setActiveSubTab('calendario')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'calendario' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            Meu Calendário
          </button>
          <button
            onClick={() => setActiveSubTab('proposta')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'proposta' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <FileCheck className="w-3.5 h-3.5" />
            Proposta da Equipe
          </button>
          <button
            onClick={() => setActiveSubTab('referencias')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'referencias' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Referências
          </button>
          <button
            onClick={() => setActiveSubTab('ideias')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'ideias' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            Bloco de Ideias
          </button>
          <button
            onClick={() => setActiveSubTab('manual')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'manual' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <span>Manual de Marca</span>
          </button>
          <button
            onClick={() => setActiveSubTab('ia_editorial')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'ia_editorial' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            IA Editorial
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
      {/* 1. MEU CALENDÁRIO EDITORIAL */}
      {/* ======================================================== */}
      {activeSubTab === 'calendario' && <MeuCalendarioEditorial embedded />}

      {/* ======================================================== */}
      {/* 2. PROPOSTA DE CALENDÁRIO EDITORIAL DA EQUIPE */}
      {/* ======================================================== */}
      {/* ======================================================== */}
      {/* 2. PROPOSTA DE CALENDÁRIO EDITORIAL */}
      {/* ======================================================== */}
      {activeSubTab === 'proposta' && <PropostaEditorialView embedded />}

      {/* ======================================================== */}
      {/* 3. BASE DE REFERÊNCIAS */}
      {/* ======================================================== */}
      {activeSubTab === 'referencias' && <BaseReferenciasView embedded />}

      {/* ======================================================== */}
      {/* 4. BLOCO DE IDEIAS */}
      {/* ======================================================== */}
      {activeSubTab === 'ideias' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
              Meu Bloco de Ideias
            </h2>
            <p className="text-xs text-[#1e3f53]/70">
              Anote pensamentos, ganchos e insights rapidamente. Depois você pode transformar qualquer ideia em uma publicação do seu calendário!
            </p>
          </div>

          {/* Quick Idea Form */}
          <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
            <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">
              Registrar Nova Ideia
            </h3>
            <textarea
              rows={3}
              placeholder="Digite o gancho ou a ideia que você teve agora..."
              value={ideaText}
              onChange={(e) => setIdeaText(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                type="text"
                placeholder="Tags opcionais (ex.: reels, bastidores, lançamento)"
                value={ideaTags}
                onChange={(e) => setIdeaTags(e.target.value)}
                className="w-full sm:max-w-xs px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
              />
              <button
                type="button"
                onClick={handleAddIdea}
                className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl transition-colors cursor-pointer self-end"
              >
                Salvar Ideia
              </button>
            </div>
          </div>

          {/* Search Ideas */}
          {ideas.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1e3f53]/40" />
              <input
                type="text"
                placeholder="Filtrar ideias salvas..."
                value={ideaSearch}
                onChange={(e) => setIdeaSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-[#1e3f53]/15 rounded-xl text-xs text-[#1e3f53]"
              />
            </div>
          )}

          {/* Ideas List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ideas
              .filter((i) => i.text.toLowerCase().includes(ideaSearch.toLowerCase()))
              .map((idea) => (
                <div key={idea.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-[#1e3f53]/60 block mb-2 font-mono">
                      {idea.createdAt.split('T')[0]}
                    </span>
                    <p className="text-xs text-[#1e3f53] leading-relaxed whitespace-pre-line mb-3">
                      {idea.text}
                    </p>
                    {idea.tags && idea.tags.length > 0 && (
                      <div className="text-[10px] text-[#1e3f53]/60 mb-3">
                        Tags: {idea.tags.join(', ')}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between">
                    <button
                      onClick={() => handleConvertIdeaToPost(idea)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3f53] hover:underline cursor-pointer"
                    >
                      <CalendarIcon className="w-3.5 h-3.5" />
                      <span>Agendar no Calendário</span>
                    </button>
                    <button
                      onClick={async () => {
                        if (confirm('Excluir esta ideia?')) {
                          await api.deleteIdea(idea.id);
                          setIdeas(ideas.filter((i) => i.id !== idea.id));
                        }
                      }}
                      className="text-[#1e3f53]/40 hover:text-red-600 p-1"
                      title="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. MEU MANUAL DE MARCA */}
      {/* ======================================================== */}
      {activeSubTab === 'manual' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Meu Manual de Marca Individual
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Diretrizes de identidade, paleta, tom de voz e posicionamento literário
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setIsEditingManual(!isEditingManual)}
                className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl cursor-pointer"
              >
                {isEditingManual ? 'Cancelar Edição' : 'Editar Manual'}
              </button>
            )}
          </div>

          {isAdmin && isEditingManual && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">Configurar Manual de Marca</h3>
              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título do Manual</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Ex.: Manual de Identidade Visual e Voz do Autor"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Diretrizes / Posicionamento / Tom de Voz</label>
                <textarea
                  rows={4}
                  value={manualDesc}
                  onChange={(e) => setManualDesc(e.target.value)}
                  placeholder="Descreva tom de voz, persona leitora, temas-chave e orientações de estilo..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Link do Manual (Canva / Drive / PDF)</label>
                <input
                  type="url"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveManual}
                  className="px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Salvar Manual
                </button>
              </div>
            </div>
          )}

          {manual ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                <h3 className="text-base font-bold text-[#1e3f53]">{manual.title}</h3>
                <span className="text-[11px] text-[#1e3f53]/60 font-mono">
                  Atualizado em {manual.updatedAt.split('T')[0]}
                </span>
              </div>
              <div className="text-xs text-[#1e3f53]/80 leading-relaxed whitespace-pre-line">
                {manual.description}
              </div>
              {manual.externalUrl && (
                <div className="pt-3">
                  <a
                    href={manual.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] transition-colors"
                  >
                    <span>Acessar Arquivo Completo do Manual</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
              <BookOpen className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1e3f53]">Manual de marca em elaboração</p>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                A equipe do Plano Diretor disponibilizará o manual de marca personalizado durante o ciclo de mentoria.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. IA EDITORIAL */}
      {/* ======================================================== */}
      {activeSubTab === 'ia_editorial' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-5 h-5 text-[#1e3f53]" />
                <h2 className="text-base font-bold text-[#1e3f53]">IA Editorial GC</h2>
              </div>
              <p className="text-xs text-[#1e3f53]/70">
                Assistente de produção e inteligência de conteúdo baseado no modelo Gemini do servidor. As sugestões geradas são instrumentos de apoio e devem ser revisadas por você antes de publicar.
              </p>
            </div>

            {/* Action selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setAiAction('suggest_ideas')}
                className={`p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                  aiAction === 'suggest_ideas'
                    ? 'border-[#1e3f53] bg-[#1e3f53]/10 font-bold text-[#1e3f53]'
                    : 'border-[#1e3f53]/15 hover:bg-[#f1f1f1]'
                }`}
              >
                1. Sugerir Ideias
              </button>
              <button
                type="button"
                onClick={() => setAiAction('script_reels')}
                className={`p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                  aiAction === 'script_reels'
                    ? 'border-[#1e3f53] bg-[#1e3f53]/10 font-bold text-[#1e3f53]'
                    : 'border-[#1e3f53]/15 hover:bg-[#f1f1f1]'
                }`}
              >
                2. Roteiro de Reels
              </button>
              <button
                type="button"
                onClick={() => setAiAction('structure_carousel')}
                className={`p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                  aiAction === 'structure_carousel'
                    ? 'border-[#1e3f53] bg-[#1e3f53]/10 font-bold text-[#1e3f53]'
                    : 'border-[#1e3f53]/15 hover:bg-[#f1f1f1]'
                }`}
              >
                3. Estrutura de Carrossel
              </button>
              <button
                type="button"
                onClick={() => setAiAction('detect_repetition')}
                className={`p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                  aiAction === 'detect_repetition'
                    ? 'border-[#1e3f53] bg-[#1e3f53]/10 font-bold text-[#1e3f53]'
                    : 'border-[#1e3f53]/15 hover:bg-[#f1f1f1]'
                }`}
              >
                4. Detectar Repetições
              </button>
            </div>

            {/* Inputs */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1e3f53] mb-1">
                  {aiAction === 'suggest_ideas' ? 'Tema ou Foco da Série' : 'Texto da Ideia ou Rascunho'}
                </label>
                <textarea
                  rows={3}
                  value={aiPromptIdea}
                  onChange={(e) => setAiPromptIdea(e.target.value)}
                  placeholder="Descreva a ideia, o trecho do livro ou o tema que deseja desenvolver..."
                  className="w-full px-3.5 py-2.5 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">Objetivo Estratégico</label>
                  <input
                    type="text"
                    value={aiGoal}
                    onChange={(e) => setAiGoal(e.target.value)}
                    placeholder="Ex.: Atrair novos leitores, Pré-venda, Engajamento"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] mb-1">Formato</label>
                  <select
                    value={aiFormat}
                    onChange={(e) => setAiFormat(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="Reels">Reels</option>
                    <option value="Carrossel">Carrossel</option>
                    <option value="Stories">Sequência de Stories</option>
                    <option value="Post Estático">Post Estático</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 text-xs text-[#1e3f53]/80 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiIncludeBrand}
                    onChange={(e) => setAiIncludeBrand(e.target.checked)}
                    className="rounded text-[#1e3f53]"
                  />
                  <span>Considerar meu Manual de Marca no prompt</span>
                </label>

                <button
                  type="button"
                  onClick={handleRunAI}
                  disabled={isAiLoading}
                  className="px-5 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isAiLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Gerando com IA...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Processar Sugestão</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Result Area */}
            {aiResult && (
              <div className="pt-5 border-t border-[#1e3f53]/15 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">
                      Sugestão Gerada por IA
                    </span>
                    <span className="text-[10px] text-[#1e3f53]/60">(Revisão humana recomendada)</span>
                  </div>
                  <button
                    onClick={handleSaveAISuggestionToIdeas}
                    className="text-xs text-[#1e3f53] font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Salvar no Bloco de Ideias</span>
                  </button>
                </div>

                <div className="bg-[#f1f1f1]/70 p-5 rounded-2xl border border-[#1e3f53]/15 text-xs text-[#1e3f53] leading-relaxed whitespace-pre-line max-h-96 overflow-y-auto">
                  {aiResult}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
