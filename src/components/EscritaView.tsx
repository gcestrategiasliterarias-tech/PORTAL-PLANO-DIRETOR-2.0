import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { PublishedBook, PublicationProject } from '../types/index.ts';
import {
  BookOpen,
  Calendar,
  Plus,
  Trash2,
  ExternalLink,
  Clock,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export function EscritaView() {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'livros' | 'projetos'>('livros');

  // Livros
  const [books, setBooks] = useState<PublishedBook[]>([]);
  const [showAddBook, setShowAddBook] = useState(false);
  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bCoverUrl, setBCoverUrl] = useState('');
  const [bSynopsis, setBSynopsis] = useState('');
  const [bYear, setBYear] = useState(new Date().getFullYear().toString());
  const [bPublisher, setBPublisher] = useState('');
  const [bIsbn, setBIsbn] = useState('');
  const [bGenre, setBGenre] = useState('Literatura Infantojuvenil');
  const [bBuyLinks, setBBuyLinks] = useState('');

  // Projetos
  const [projects, setProjects] = useState<PublicationProject[]>([]);
  const [showAddProject, setShowAddProject] = useState(false);
  const [pProvisionalTitle, setPProvisionalTitle] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pStage, setPStage] = useState('Primeiro rascunho');
  const [pEstConclusion, setPEstConclusion] = useState('');
  const [pEstSubmission, setPEstSubmission] = useState('');
  const [pEstPublication, setPEstPublication] = useState('');
  const [pNextAction, setPNextAction] = useState('');
  const [pNotes, setPNotes] = useState('');

  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [booksData, projectsData] = await Promise.all([
          api.getBooks(),
          api.getProjects(),
        ]);
        setBooks(booksData);
        setProjects(projectsData);
      } catch (err) {
        console.error('Erro ao carregar dados de escrita:', err);
      }
    }
    loadData();
  }, []);

  // Add Book
  const handleAddBook = async () => {
    if (!bTitle || !bSynopsis) {
      alert('Título e sinopse são obrigatórios.');
      return;
    }
    try {
      const newBook = await api.createBook({
        title: bTitle,
        subtitle: bSubtitle,
        coverUrl: bCoverUrl,
        synopsis: bSynopsis,
        publicationYear: bYear,
        publisher: bPublisher,
        isbn: bIsbn,
        genre: bGenre,
        buyLinks: bBuyLinks,
      });
      setBooks([newBook, ...books]);
      setShowAddBook(false);
      setBTitle('');
      setBSynopsis('');
      setBSubtitle('');
      setBCoverUrl('');
      setBPublisher('');
      setBIsbn('');
      setBBuyLinks('');
      showFeedback('Livro cadastrado com sucesso!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Add Project
  const handleAddProject = async () => {
    if (!pProvisionalTitle) {
      alert('Título provisório é obrigatório.');
      return;
    }
    try {
      const newPrj = await api.createProject({
        provisionalTitle: pProvisionalTitle,
        description: pDescription,
        currentStage: pStage,
        estimatedConclusion: pEstConclusion,
        estimatedSubmission: pEstSubmission,
        estimatedPublication: pEstPublication,
        nextPlannedAction: pNextAction,
        notes: pNotes,
      });
      setProjects([newPrj, ...projects]);
      setShowAddProject(false);
      setPProvisionalTitle('');
      setPDescription('');
      setPNextAction('');
      setPNotes('');
      showFeedback('Projeto em andamento cadastrado!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e3f53]/15 pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#1e3f53] tracking-tight">Área de Escrita</h1>
          <p className="text-xs text-[#1e3f53]/70 mt-1">
            Registro de bibliografia publicada e planejamento de previsibilidade de novos originais
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#1e3f53]/15 self-start">
          <button
            onClick={() => setActiveSubTab('livros')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'livros' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Livros Publicados ({books.length})
          </button>
          <button
            onClick={() => setActiveSubTab('projetos')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'projetos' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Previsibilidade de Publicação ({projects.length})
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
      {/* 1. LIVROS PUBLICADOS */}
      {/* ======================================================== */}
      {activeSubTab === 'livros' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
              Catálogo de Livros Publicados
            </h2>
            <button
              onClick={() => setShowAddBook(!showAddBook)}
              className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cadastrar Novo Livro</span>
            </button>
          </div>

          {showAddBook && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">Novo Livro Publicado</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título do Livro *</label>
                  <input
                    type="text"
                    required
                    value={bTitle}
                    onChange={(e) => setBTitle(e.target.value)}
                    placeholder="Ex.: O Menino e o Vento da Colina"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Subtítulo (Opcional)</label>
                  <input
                    type="text"
                    value={bSubtitle}
                    onChange={(e) => setBSubtitle(e.target.value)}
                    placeholder="Ex.: Uma jornada de descobertas"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Editora</label>
                  <input
                    type="text"
                    value={bPublisher}
                    onChange={(e) => setBPublisher(e.target.value)}
                    placeholder="Nome da editora"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Ano de Publicação</label>
                  <input
                    type="text"
                    value={bYear}
                    onChange={(e) => setBYear(e.target.value)}
                    placeholder="2025"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Gênero Literário</label>
                  <input
                    type="text"
                    value={bGenre}
                    onChange={(e) => setBGenre(e.target.value)}
                    placeholder="Infantil, Romance, Suspense..."
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">ISBN</label>
                  <input
                    type="text"
                    value={bIsbn}
                    onChange={(e) => setBIsbn(e.target.value)}
                    placeholder="978-65-00000-0-0"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">URL da Imagem da Capa</label>
                  <input
                    type="url"
                    value={bCoverUrl}
                    onChange={(e) => setBCoverUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Sinopse Oficial *</label>
                <textarea
                  rows={3}
                  required
                  value={bSynopsis}
                  onChange={(e) => setBSynopsis(e.target.value)}
                  placeholder="Sinopse completa da obra..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Link de Compra ou Divulgação</label>
                <input
                  type="url"
                  value={bBuyLinks}
                  onChange={(e) => setBBuyLinks(e.target.value)}
                  placeholder="https://amazon.com.br/... ou site do autor"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddBook(false)}
                  className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAddBook}
                  className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Salvar Livro
                </button>
              </div>
            </div>
          )}

          {books.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
              <BookOpen className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1e3f53]">Nenhum livro publicado registrado</p>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                Registre seus livros já lançados com capa, sinopse, editora e links de compra para compor sua bibliografia.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {books.map((book) => (
                <div key={book.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 overflow-hidden flex flex-col justify-between">
                  <div>
                    {book.coverUrl ? (
                      <div className="h-48 bg-[#f1f1f1] overflow-hidden border-b border-[#1e3f53]/10">
                        <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="h-32 bg-[#f1f1f1] flex items-center justify-center text-[#1e3f53]/30 border-b border-[#1e3f53]/10">
                        <BookOpen className="w-8 h-8" />
                      </div>
                    )}
                    <div className="p-5 space-y-2">
                      <div className="text-[10px] text-[#1e3f53]/70 flex items-center justify-between">
                        <span>{book.genre}</span>
                        <span>{book.publicationYear}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#1e3f53]">{book.title}</h3>
                      {book.subtitle && (
                        <p className="text-xs text-[#1e3f53]/70 font-medium">{book.subtitle}</p>
                      )}
                      {book.publisher && (
                        <p className="text-[11px] text-[#1e3f53]/80">Editora: {book.publisher}</p>
                      )}
                      <p className="text-xs text-[#1e3f53]/80 line-clamp-4 leading-relaxed pt-1">
                        {book.synopsis}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 pt-0 border-t border-[#1e3f53]/10 mt-3 flex items-center justify-between">
                    {book.buyLinks ? (
                      <a
                        href={book.buyLinks}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#1e3f53] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Onde Comprar</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#1e3f53]/40">Sem link cadastrado</span>
                    )}
                    <button
                      onClick={async () => {
                        if (confirm('Excluir este livro?')) {
                          await api.deleteBook(book.id);
                          setBooks(books.filter((b) => b.id !== book.id));
                        }
                      }}
                      className="text-xs text-red-600 hover:underline p-1"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. PREVISIBILIDADE DE PUBLICAÇÃO */}
      {/* ======================================================== */}
      {activeSubTab === 'projetos' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Projetos Literários e Previsibilidade
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Acompanhe o cronograma estimado dos seus novos originais, etapas de escrita, revisão e submissão
              </p>
            </div>

            <button
              onClick={() => setShowAddProject(!showAddProject)}
              className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo Projeto Literário</span>
            </button>
          </div>

          {/* Form */}
          {showAddProject && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">
                Cadastrar Projeto em Andamento
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título Provisório *</label>
                  <input
                    type="text"
                    required
                    value={pProvisionalTitle}
                    onChange={(e) => setPProvisionalTitle(e.target.value)}
                    placeholder="Ex.: Projeto Crônicas do Sertão (Título Provisório)"
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Etapa Atual</label>
                  <select
                    value={pStage}
                    onChange={(e) => setPStage(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="Estruturação de enredo / sinopse">Estruturação de enredo / sinopse</option>
                    <option value="Primeiro rascunho">Primeiro rascunho</option>
                    <option value="Rascunho finalizado">Rascunho finalizado</option>
                    <option value="Revisão e leitura crítica">Revisão e leitura crítica</option>
                    <option value="Ilustração e diagramação">Ilustração e diagramação</option>
                    <option value="Preparação de proposta para editora">Preparação de proposta para editora</option>
                    <option value="Em negociação com editoras">Em negociação com editoras</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Descrição / Ideia Central</label>
                <textarea
                  rows={2}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  placeholder="Gênero, público-alvo, sinopse preliminar..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                    Previsão Estimada de Conclusão do Texto
                  </label>
                  <input
                    type="month"
                    value={pEstConclusion}
                    onChange={(e) => setPEstConclusion(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                    Previsão Estimada de Envio para Editora
                  </label>
                  <input
                    type="month"
                    value={pEstSubmission}
                    onChange={(e) => setPEstSubmission(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                    Previsão Estimada de Publicação
                  </label>
                  <input
                    type="month"
                    value={pEstPublication}
                    onChange={(e) => setPEstPublication(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Próxima Ação Planejada</label>
                <input
                  type="text"
                  value={pNextAction}
                  onChange={(e) => setPNextAction(e.target.value)}
                  placeholder="Ex.: Terminar o capítulo 4 até o próximo checkpoint"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              {/* Disclaimer */}
              <div className="p-3 bg-[#f1f1f1] rounded-xl text-[11px] text-[#1e3f53]/80 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#1e3f53] mt-0.5" />
                <span>
                  <strong>Aviso:</strong> As previsões registradas são identificadas como estimativas de planejamento estratégico da mentoria, não como datas garantidas de publicação.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddProject(false)}
                  className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAddProject}
                  className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Salvar Projeto
                </button>
              </div>
            </div>
          )}

          {/* List of projects */}
          {projects.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
              <Clock className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1e3f53]">Nenhum projeto literário em andamento</p>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                Cadastre os livros e contos que você está escrevendo para acompanhar seu cronograma de conclusão e envio.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {projects.map((prj) => (
                <div key={prj.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#1e3f53]/70">
                      <span className="font-semibold text-[#1e3f53]">{prj.currentStage}</span>
                      <span>Atualizado em {prj.updatedAt.split('T')[0]}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1e3f53]">{prj.provisionalTitle}</h3>
                    {prj.description && (
                      <p className="text-xs text-[#1e3f53]/80 leading-relaxed">{prj.description}</p>
                    )}

                    {/* Estimates Strip */}
                    <div className="grid grid-cols-3 gap-2 bg-[#f1f1f1]/70 p-2.5 rounded-xl border border-[#1e3f53]/10 text-center">
                      <div>
                        <span className="text-[10px] text-[#1e3f53]/60 block">Conclusão Est.</span>
                        <span className="text-xs font-semibold text-[#1e3f53]">
                          {prj.estimatedConclusion || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#1e3f53]/60 block">Envio Editora</span>
                        <span className="text-xs font-semibold text-[#1e3f53]">
                          {prj.estimatedSubmission || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#1e3f53]/60 block">Publicação Est.</span>
                        <span className="text-xs font-semibold text-[#1e3f53]">
                          {prj.estimatedPublication || '—'}
                        </span>
                      </div>
                    </div>

                    {prj.nextPlannedAction && (
                      <div className="text-xs text-[#1e3f53] font-medium flex items-center gap-1.5 pt-1">
                        <span className="text-[#1e3f53]/60">Próxima ação:</span>
                        <span>{prj.nextPlannedAction}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end">
                    <button
                      onClick={async () => {
                        if (confirm('Excluir este projeto literário?')) {
                          await api.deleteProject(prj.id);
                          setProjects(projects.filter((p) => p.id !== prj.id));
                        }
                      }}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
