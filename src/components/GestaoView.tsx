import { useState, useEffect, type ChangeEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { ContractTemplate, ProfessionalPhoto, PortfolioItem } from '../types/index.ts';
import {
  FileText,
  Image as ImageIcon,
  Briefcase,
  Download,
  Upload,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';

export function GestaoView() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [activeSubTab, setActiveSubTab] = useState<'portfolio' | 'contratos' | 'fotos'>('portfolio');

  // Portfolio items
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [showAddPortfolio, setShowAddPortfolio] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCategory, setPCategory] = useState('Ilustração');
  const [pLink, setPLink] = useState('');
  const [pMediaUrl, setPMediaUrl] = useState('');

  // Contract Templates
  const [contracts, setContracts] = useState<ContractTemplate[]>([]);
  const [showAddContract, setShowAddContract] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cFile, setCFile] = useState<File | null>(null);

  // Photos
  const [photos, setPhotos] = useState<ProfessionalPhoto[]>([]);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [contractsData, photosData, portfolioData] = await Promise.all([
          api.getContractTemplates(),
          api.getProfessionalPhotos(),
          api.getPortfolio(),
        ]);
        setContracts(contractsData);
        setPhotos(photosData);
        setPortfolioItems(portfolioData);
      } catch (err) {
        console.error('Erro ao carregar dados de gestão:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  // Add Portfolio Item
  const handleAddPortfolio = async () => {
    if (!pTitle.trim()) return;
    try {
      const newItem = await api.createPortfolio({
        title: pTitle,
        description: pDesc,
        category: pCategory,
        linkUrl: pLink,
        mediaUrl: pMediaUrl,
      });
      setPortfolioItems([newItem, ...portfolioItems]);
      setPTitle('');
      setPDesc('');
      setPLink('');
      setPMediaUrl('');
      setShowAddPortfolio(false);
      showFeedback('Item adicionado ao portfólio com sucesso!');
    } catch (err: any) {
      alert(err.message || 'Erro ao adicionar item.');
    }
  };

  const handleDeletePortfolio = async (id: string) => {
    if (!confirm('Deseja excluir este item do portfólio?')) return;
    try {
      await api.deletePortfolio(id);
      setPortfolioItems(portfolioItems.filter((i) => i.id !== id));
      showFeedback('Item excluído.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Add Contract Template (Admin only)
  const handleAddContract = async () => {
    if (!cTitle.trim() || !cFile) {
      alert('Informe o título e selecione o arquivo do contrato.');
      return;
    }
    try {
      const uploadRes = await api.uploadFile(cFile);
      const newTmpl = await api.createContractTemplate({
        title: cTitle,
        description: cDesc,
        fileUrl: uploadRes.url,
        fileName: cFile.name,
      });
      setContracts([...contracts, newTmpl]);
      setCTitle('');
      setCDesc('');
      setCFile(null);
      setShowAddContract(false);
      showFeedback('Modelo de contrato publicado!');
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar contrato.');
    }
  };

  // Add Professional Photo
  const handleUploadPhoto = async () => {
    if (!photoFile) {
      alert('Selecione uma fotografia.');
      return;
    }
    setIsUploadingPhoto(true);
    try {
      const uploadRes = await api.uploadFile(photoFile);
      const newPhoto = await api.createProfessionalPhoto({
        title: photoTitle.trim() || 'Foto Profissional',
        photoUrl: uploadRes.url,
        userId: isAdmin ? 'all' : user!.id,
      });
      setPhotos([newPhoto, ...photos]);
      setPhotoTitle('');
      setPhotoFile(null);
      showFeedback('Fotografia publicada com sucesso!');
    } catch (err: any) {
      alert(err.message || 'Erro ao enviar foto.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async (id: string) => {
    if (!confirm('Deseja excluir esta foto?')) return;
    try {
      await api.deleteProfessionalPhoto(id);
      setPhotos(photos.filter((p) => p.id !== id));
      showFeedback('Foto excluída.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e3f53]/15 pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#1e3f53] tracking-tight">Área de Gestão</h1>
          <p className="text-xs text-[#1e3f53]/70 mt-1">
            Portfólio profissional, modelos de contratos e galeria de fotos para divulgação
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#1e3f53]/15 self-start">
          <button
            onClick={() => setActiveSubTab('portfolio')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'portfolio' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Portfólio
          </button>
          <button
            onClick={() => setActiveSubTab('contratos')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'contratos' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Modelos de Contratos
          </button>
          <button
            onClick={() => setActiveSubTab('fotos')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'fotos' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Fotos Profissionais
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. PORTFÓLIO */}
      {/* ======================================================== */}
      {activeSubTab === 'portfolio' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
              Meu Portfólio Profissional
            </h2>
            <button
              onClick={() => setShowAddPortfolio(!showAddPortfolio)}
              className="px-3 py-1.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar ao Portfólio</span>
            </button>
          </div>

          {showAddPortfolio && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">Novo Item de Portfólio</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título do Projeto</label>
                  <input
                    type="text"
                    placeholder="Ex.: Série de Ilustrações para Conto Clássico"
                    value={pTitle}
                    onChange={(e) => setPTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Categoria</label>
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  >
                    <option value="Ilustração">Ilustração</option>
                    <option value="Texto & Narrativa">Texto & Narrativa</option>
                    <option value="Design Editorial">Design Editorial</option>
                    <option value="Capa de Livro">Capa de Livro</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Descrição</label>
                <textarea
                  rows={2}
                  placeholder="Detalhes, técnica utilizada ou sinopse do projeto..."
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Link Externo (Behance, Site, etc.)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={pLink}
                    onChange={(e) => setPLink(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">URL da Imagem de Destaque</label>
                  <input
                    type="url"
                    placeholder="https://... ou anexe via fotos"
                    value={pMediaUrl}
                    onChange={(e) => setPMediaUrl(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPortfolio(false)}
                  className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAddPortfolio}
                  className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Salvar
                </button>
              </div>
            </div>
          )}

          {portfolioItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
              <Briefcase className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1e3f53]">Nenhum item cadastrado no portfólio</p>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                Cadastre seus principais projetos, séries ilustradas e publicações para que a equipe acompanhe seu trabalho.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {portfolioItems.map((item) => (
                <div key={item.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 overflow-hidden flex flex-col justify-between">
                  <div>
                    {item.mediaUrl && (
                      <div className="h-40 bg-[#f1f1f1] overflow-hidden border-b border-[#1e3f53]/10">
                        <img src={item.mediaUrl} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-[#1e3f53]/70">
                        <span>{item.category}</span>
                        <span>{item.createdAt.split('T')[0]}</span>
                      </div>
                      <h4 className="text-sm font-bold text-[#1e3f53]">{item.title}</h4>
                      {item.description && (
                        <p className="text-xs text-[#1e3f53]/80 line-clamp-3 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-4 pt-0 flex items-center justify-between border-t border-[#1e3f53]/10 mt-3">
                    {item.linkUrl ? (
                      <a
                        href={item.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#1e3f53] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Ver projeto</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#1e3f53]/40">Sem link externo</span>
                    )}
                    <button
                      onClick={() => handleDeletePortfolio(item.id)}
                      className="p-1 text-[#1e3f53]/50 hover:text-red-600 transition-colors"
                      title="Excluir item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. MODELOS DE CONTRATOS */}
      {/* ======================================================== */}
      {activeSubTab === 'contratos' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Modelos de Contratos e Documentos
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Documentos oficiais disponibilizados pela equipe GC para download e consulta
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setShowAddContract(!showAddContract)}
                className="px-3 py-1.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publicar Novo Modelo</span>
              </button>
            )}
          </div>

          {isAdmin && showAddContract && (
            <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
              <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">Publicar Documento</h3>
              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título do Documento</label>
                <input
                  type="text"
                  placeholder="Ex.: Modelo de Contrato de Ilustração com Editora"
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Descrição</label>
                <textarea
                  rows={2}
                  placeholder="Instruções de preenchimento ou resumo das cláusulas..."
                  value={setCDesc as any}
                  onChange={(e) => setCDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Arquivo (PDF / Word)</label>
                <input
                  type="file"
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setCFile(e.target.files?.[0] || null)}
                  className="text-xs text-[#1e3f53]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddContract(false)}
                  className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleAddContract}
                  className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
                >
                  Publicar
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {contracts.map((doc) => (
              <div key={doc.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#1e3f53]/60 mb-2">
                    <FileText className="w-4 h-4 text-[#1e3f53]" />
                    <span>Atualizado em {doc.updatedAt.split('T')[0]}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#1e3f53] mb-1">{doc.title}</h3>
                  <p className="text-xs text-[#1e3f53]/70 leading-relaxed mb-4">{doc.description}</p>
                </div>
                <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between">
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={doc.fileName}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar Arquivo ({doc.fileName})</span>
                  </a>
                  {isAdmin && (
                    <button
                      onClick={async () => {
                        if (confirm('Excluir este modelo?')) {
                          await api.deleteContractTemplate(doc.id);
                          setContracts(contracts.filter((c) => c.id !== doc.id));
                        }
                      }}
                      className="text-xs text-red-600 hover:underline p-1"
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. FOTOS PROFISSIONAIS */}
      {/* ======================================================== */}
      {activeSubTab === 'fotos' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53]">
                Galeria de Fotos Profissionais
              </h2>
              <p className="text-xs text-[#1e3f53]/70">
                Fotografias oficiais em alta resolução para divulgação, imprensa, orelhas de livros e redes sociais
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl cursor-pointer inline-flex items-center gap-1.5 transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{isUploadingPhoto ? 'Enviando...' : 'Enviar Fotografia'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setPhotoFile(file);
                      const title = prompt('Título ou legenda para a foto:', file.name);
                      setPhotoTitle(title || file.name);
                      // Trigger direct upload
                      setTimeout(() => handleUploadPhoto(), 100);
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {photos.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
              <ImageIcon className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#1e3f53]">Nenhuma fotografia profissional registrada</p>
              <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
                Envie retratos profissionais em alta resolução para que fiquem salvos e acessíveis para diagramação e materiais de imprensa.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {photos.map((photo) => (
                <div key={photo.id} className="bg-white rounded-2xl border border-[#1e3f53]/15 overflow-hidden group flex flex-col justify-between">
                  <div className="aspect-square bg-[#f1f1f1] overflow-hidden relative">
                    <img
                      src={photo.photoUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3">
                    <h4 className="text-xs font-semibold text-[#1e3f53] truncate">{photo.title}</h4>
                    <span className="text-[10px] text-[#1e3f53]/60 block">{photo.createdAt.split('T')[0]}</span>
                    <div className="mt-2 pt-2 border-t border-[#1e3f53]/10 flex items-center justify-between">
                      <a
                        href={photo.photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="text-[11px] font-medium text-[#1e3f53] hover:underline flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Baixar</span>
                      </a>
                      <button
                        onClick={() => handleDeletePhoto(photo.id)}
                        className="text-xs text-red-600 hover:text-red-700"
                        title="Excluir foto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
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
