import { useState, useEffect, type ChangeEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type {
  Course,
  CourseContent,
  CalendarEvent,
  CourseAttachment,
  CourseExternalLink,
} from '../types/index.ts';
import {
  GraduationCap,
  Calendar,
  BookOpen,
  Video,
  FileText,
  Clock,
  Plus,
  ExternalLink,
  ChevronRight,
  Download,
  ArrowUpRight,
  CheckCircle2,
  Trash2,
  Upload,
  Link as LinkIcon,
  HelpCircle,
  AlertCircle,
  FileDown,
  Layers,
  ArrowLeft,
} from 'lucide-react';

export function AulasView() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseContents, setCourseContents] = useState<CourseContent[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  // Add Course Modal (Admin)
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');

  // Comprehensive Multimodal Content Form (Admin)
  const [showAddContent, setShowAddContent] = useState(false);
  const [cntTitle, setCntTitle] = useState('');
  const [cntDesc, setCntDesc] = useState('');
  const [cntVideoUrl, setCntVideoUrl] = useState('');
  const [cntText, setCntText] = useState('');
  const [cntActivityPrompt, setCntActivityPrompt] = useState('');
  const [cntActivityDeadline, setCntActivityDeadline] = useState('');
  const [cntLiveInstructions, setCntLiveInstructions] = useState('');

  // Multimodal Attachments (PDFs, Slides, Documents)
  const [cntAttachments, setCntAttachments] = useState<CourseAttachment[]>([]);
  const [newAttName, setNewAttName] = useState('');
  const [newAttUrl, setNewAttUrl] = useState('');
  const [isUploadingAtt, setIsUploadingAtt] = useState(false);

  // Multimodal External Links
  const [cntExternalLinks, setCntExternalLinks] = useState<CourseExternalLink[]>([]);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const [loading, setLoading] = useState(true);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [crs, evts] = await Promise.all([
          api.getCourses(),
          api.getEvents(),
        ]);
        setCourses(crs);
        setEvents(evts);
      } catch (err) {
        console.error('Erro ao carregar aulas:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // When selecting a course to open its exclusive dedicated page
  const handleSelectCourse = async (course: Course) => {
    setSelectedCourse(course);
    setShowAddContent(false);
    try {
      const contents = await api.getCourseContents(course.id);
      setCourseContents(contents);
    } catch (err) {
      console.error(err);
    }
  };

  // Add an attachment via direct file upload
  const handleFileUploadAttachment = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAtt(true);
    try {
      const res = await api.uploadFile(file);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const newAtt: CourseAttachment = {
        name: file.name,
        url: res.url,
        type: file.name.endsWith('.pdf') ? 'pdf' : 'doc',
        size: `${sizeMB} MB`,
      };
      setCntAttachments([...cntAttachments, newAtt]);
      showFeedback(`Arquivo "${file.name}" anexado com sucesso!`);
    } catch (err: any) {
      alert(err.message || 'Erro ao fazer upload do arquivo.');
    } finally {
      setIsUploadingAtt(false);
      e.target.value = '';
    }
  };

  // Add an attachment via external URL
  const handleAddUrlAttachment = () => {
    if (!newAttName.trim() || !newAttUrl.trim()) {
      alert('Informe o nome do documento e o link do arquivo.');
      return;
    }
    const newAtt: CourseAttachment = {
      name: newAttName.trim(),
      url: newAttUrl.trim(),
      type: newAttUrl.includes('.pdf') ? 'pdf' : 'doc',
    };
    setCntAttachments([...cntAttachments, newAtt]);
    setNewAttName('');
    setNewAttUrl('');
  };

  const handleRemoveAttachment = (index: number) => {
    setCntAttachments(cntAttachments.filter((_, idx) => idx !== index));
  };

  // Add an external link
  const handleAddExternalLink = () => {
    if (!newLinkTitle.trim() || !newLinkUrl.trim()) {
      alert('Informe o título do link e o endereço URL.');
      return;
    }
    setCntExternalLinks([...cntExternalLinks, { title: newLinkTitle.trim(), url: newLinkUrl.trim() }]);
    setNewLinkTitle('');
    setNewLinkUrl('');
  };

  const handleRemoveExternalLink = (index: number) => {
    setCntExternalLinks(cntExternalLinks.filter((_, idx) => idx !== index));
  };

  // Create New Course
  const handleCreateCourse = async () => {
    if (!cTitle.trim()) return;
    try {
      const newC = await api.createCourse({
        title: cTitle.trim(),
        description: cDesc.trim(),
      });
      setCourses([...courses, newC]);
      setShowAddCourse(false);
      setCTitle('');
      setCDesc('');
      showFeedback('Matéria criada com sucesso!');
    } catch (err: any) {
      alert(err.message || 'Erro ao criar matéria');
    }
  };

  // Publish multimodal content into course
  const handleAddContent = async () => {
    if (!selectedCourse) return;
    if (!cntTitle.trim()) {
      alert('Informe o título da aula ou conteúdo.');
      return;
    }

    setIsSavingContent(true);
    try {
      const newCnt = await api.createCourseContent(selectedCourse.id, {
        title: cntTitle.trim(),
        description: cntDesc.trim(),
        videoUrl: cntVideoUrl.trim() || undefined,
        textContent: cntText.trim() || undefined,
        activityPrompt: cntActivityPrompt.trim() || undefined,
        activityDeadline: cntActivityDeadline || undefined,
        liveInstructions: cntLiveInstructions.trim() || undefined,
        attachments: cntAttachments.length > 0 ? cntAttachments : undefined,
        externalLinks: cntExternalLinks.length > 0 ? cntExternalLinks : undefined,
      });

      setCourseContents([...courseContents, newCnt]);
      setShowAddContent(false);
      // Reset form
      setCntTitle('');
      setCntDesc('');
      setCntVideoUrl('');
      setCntText('');
      setCntActivityPrompt('');
      setCntActivityDeadline('');
      setCntLiveInstructions('');
      setCntAttachments([]);
      setCntExternalLinks([]);
      showFeedback('Conteúdo publicado na matéria com sucesso!');
    } catch (err: any) {
      alert(err.message || 'Erro ao publicar conteúdo.');
    } finally {
      setIsSavingContent(false);
    }
  };

  // Delete Content
  const handleDeleteContent = async (id: string) => {
    if (!confirm('Deseja realmente excluir este conteúdo?')) return;
    try {
      await api.deleteCourseContent(id);
      setCourseContents(courseContents.filter((c) => c.id !== id));
      showFeedback('Conteúdo excluído.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const sortedEvents = [...events].sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Feedback banner */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW A: DEDICATED EXCLUSIVE PAGE FOR A SELECTED COURSE */}
      {/* ======================================================== */}
      {selectedCourse ? (
        <div className="space-y-6">
          {/* Back Navigation Button */}
          <button
            onClick={() => {
              setSelectedCourse(null);
              setShowAddContent(false);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#f1f1f1] border border-[#1e3f53]/15 text-[#1e3f53] text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Aulas e Matérias</span>
          </button>

          {/* Dedicated Course Hero Banner */}
          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
                Página Exclusiva da Matéria
              </span>
              <h1 className="text-2xl font-bold text-[#1e3f53]">{selectedCourse.title}</h1>
              <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl leading-relaxed">
                {selectedCourse.description || 'Ambiente com todos os materiais publicados para esta matéria.'}
              </p>
            </div>

            {isAdmin && (
              <button
                onClick={() => setShowAddContent(!showAddContent)}
                className="px-4 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddContent ? 'Fechar Formulário' : 'Publicar Conteúdo nesta Matéria'}</span>
              </button>
            )}
          </div>

          {/* ======================================================== */}
          {/* COMPREHENSIVE MULTIMODAL CONTENT PUBLICATION FORM (ADMIN) */}
          {/* ======================================================== */}
          {isAdmin && showAddContent && (
            <div className="p-6 bg-white rounded-2xl border border-[#1e3f53]/20 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/15">
                <div>
                  <h3 className="text-sm font-bold text-[#1e3f53] uppercase tracking-wide flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#1e3f53]" />
                    Publicar Todos os Materiais na Matéria
                  </h3>
                  <p className="text-[11px] text-[#1e3f53]/70 mt-0.5">
                    Adicione todos os tipos de materiais juntos: vídeo da aula, textos, arquivos para download (PDFs), atividades e links.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddContent(false)}
                  className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Section 1: Informações Básicas */}
              <div className="space-y-3 bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                <span className="text-xs font-bold uppercase tracking-wider text-[#1e3f53] block">
                  1. Informações Básicas da Aula
                </span>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                    Título da Aula / Conteúdo <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={cntTitle}
                    onChange={(e) => setCntTitle(e.target.value)}
                    placeholder="Ex.: Aula 02 — Estrutura Narrativa e Construção de Tensão"
                    className="w-full px-3 py-2 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                    Resumo / Descrição Geral
                  </label>
                  <input
                    type="text"
                    value={cntDesc}
                    onChange={(e) => setCntDesc(e.target.value)}
                    placeholder="Ex.: Discussão prática sobre o clímax dramático e os arcos de transformação."
                    className="w-full px-3 py-2 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>
              </div>

              {/* Section 2: Gravação e Vídeo */}
              <div className="space-y-3 bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                <div className="flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-[#1e3f53]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1e3f53]">
                    2. Gravação / Vídeo da Aula
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                    Link do Vídeo (YouTube, Vimeo, Loom ou Google Drive)
                  </label>
                  <input
                    type="url"
                    value={cntVideoUrl}
                    onChange={(e) => setCntVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=... ou https://drive.google.com/..."
                    className="w-full px-3 py-2 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>
              </div>

              {/* Section 3: Texto e Orientações Pedagógicas */}
              <div className="space-y-3 bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                <div className="flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#1e3f53]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1e3f53]">
                    3. Texto Didático, Roteiro e Orientações
                  </span>
                </div>
                <div>
                  <textarea
                    rows={4}
                    value={cntText}
                    onChange={(e) => setCntText(e.target.value)}
                    placeholder="Escreva as diretrizes pedagógicas, notas da aula ou transcrição de pontos-chave..."
                    className="w-full px-3 py-2.5 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53] leading-relaxed"
                  />
                </div>
              </div>

              {/* Section 4: Materiais para Download */}
              <div className="space-y-3 bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-[#1e3f53]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1e3f53]">
                      4. Materiais para Download (PDFs, Slides, Apostilas)
                    </span>
                  </div>
                  <span className="text-[10px] text-[#1e3f53]/70 font-semibold">
                    {cntAttachments.length} anexo(s)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                      Upload Direto de Arquivo (PDF, Word, etc.)
                    </label>
                    <label className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-[#1e3f53]/5 border border-dashed border-[#1e3f53]/30 rounded-xl text-xs text-[#1e3f53] font-medium cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingAtt ? 'Enviando...' : 'Escolher arquivo'}</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.png,.jpg,.jpeg"
                        disabled={isUploadingAtt}
                        onChange={handleFileUploadAttachment}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">
                      Ou Adicionar Link do Google Drive / Canva
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Nome do arquivo"
                        value={newAttName}
                        onChange={(e) => setNewAttName(e.target.value)}
                        className="w-1/2 px-2.5 py-1.5 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                      />
                      <input
                        type="url"
                        placeholder="URL do arquivo..."
                        value={newAttUrl}
                        onChange={(e) => setNewAttUrl(e.target.value)}
                        className="w-1/2 px-2.5 py-1.5 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                      />
                      <button
                        type="button"
                        onClick={handleAddUrlAttachment}
                        className="px-3 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] shrink-0"
                      >
                        Anexar
                      </button>
                    </div>
                  </div>
                </div>

                {cntAttachments.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {cntAttachments.map((att, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 bg-white rounded-xl border border-[#1e3f53]/15 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileDown className="w-3.5 h-3.5 text-[#1e3f53] shrink-0" />
                          <span className="font-medium text-[#1e3f53] truncate">{att.name}</span>
                          {att.size && <span className="text-[10px] text-[#1e3f53]/60">({att.size})</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(idx)}
                          className="text-red-600 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 5: Atividade Prática */}
              <div className="space-y-3 bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#1e3f53]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1e3f53]">
                    5. Atividade Prática / Desafio
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <textarea
                      rows={2}
                      value={cntActivityPrompt}
                      onChange={(e) => setCntActivityPrompt(e.target.value)}
                      placeholder="Descreva o exercício de escrita ou atividade a ser realizada..."
                      className="w-full px-3 py-2 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Prazo sugerido</label>
                    <input
                      type="date"
                      value={cntActivityDeadline}
                      onChange={(e) => setCntActivityDeadline(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                    />
                  </div>
                </div>
              </div>

              {/* Section 6: Links Complementares */}
              <div className="space-y-3 bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <LinkIcon className="w-4 h-4 text-[#1e3f53]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1e3f53]">
                      6. Links Complementares
                    </span>
                  </div>
                  <span className="text-[10px] text-[#1e3f53]/60 font-semibold">{cntExternalLinks.length} link(s)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Título do link"
                    value={newLinkTitle}
                    onChange={(e) => setNewLinkTitle(e.target.value)}
                    className="w-1/2 px-3 py-1.5 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                  <input
                    type="url"
                    placeholder="https://..."
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                    className="w-1/2 px-3 py-1.5 bg-white border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                  />
                  <button
                    type="button"
                    onClick={handleAddExternalLink}
                    className="px-3.5 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] shrink-0"
                  >
                    Adicionar
                  </button>
                </div>
                {cntExternalLinks.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {cntExternalLinks.map((lnk, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-1.5 bg-white rounded-lg border border-[#1e3f53]/15 flex items-center justify-between text-xs text-[#1e3f53]"
                      >
                        <span className="font-medium truncate">{lnk.title}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExternalLink(idx)}
                          className="text-red-600 hover:text-red-700 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1e3f53]/15">
                <button
                  type="button"
                  onClick={() => setShowAddContent(false)}
                  className="px-4 py-2 text-xs font-medium text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSavingContent}
                  onClick={handleAddContent}
                  className="px-6 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSavingContent ? 'Publicando...' : 'Publicar Conteúdo'}
                </button>
              </div>
            </div>
          )}

          {/* Published Contents List in this specific course */}
          {courseContents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center text-xs text-[#1e3f53]/70">
              Nenhum material publicado nesta matéria ainda.
            </div>
          ) : (
            <div className="space-y-6">
              {courseContents.map((content) => {
                const hasAttachments = content.attachments && content.attachments.length > 0;
                const hasExternalLinks = content.externalLinks && content.externalLinks.length > 0;

                return (
                  <div
                    key={content.id}
                    className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 sm:p-7 space-y-5 transition-shadow hover:shadow-xs"
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#1e3f53]/10">
                      <div>
                        <h2 className="text-base font-bold text-[#1e3f53]">{content.title}</h2>
                        {content.description && (
                          <p className="text-xs text-[#1e3f53]/75 mt-0.5 leading-relaxed">
                            {content.description}
                          </p>
                        )}
                      </div>

                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteContent(content.id)}
                          title="Excluir aula/conteúdo"
                          className="text-red-600 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors cursor-pointer self-end sm:self-auto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Video Player or Link */}
                    {content.videoUrl && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5 text-[#1e3f53]" />
                          Gravação da Aula
                        </span>
                        <div className="p-3.5 bg-[#f1f1f1]/60 rounded-xl border border-[#1e3f53]/15 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 truncate">
                            <Video className="w-4 h-4 text-[#1e3f53] shrink-0" />
                            <span className="text-xs font-medium text-[#1e3f53] truncate">
                              Vídeo disponível para assistir
                            </span>
                          </div>
                          <a
                            href={content.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-1.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shrink-0 transition-colors"
                          >
                            <span>Assistir Gravação</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Text / Notes */}
                    {content.textContent && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[#1e3f53]" />
                          Diretrizes & Orientações Pedagógicas
                        </span>
                        <div className="p-4 bg-[#f1f1f1]/40 rounded-xl border border-[#1e3f53]/10 text-xs text-[#1e3f53] leading-relaxed whitespace-pre-line">
                          {content.textContent}
                        </div>
                      </div>
                    )}

                    {/* Downloadable Attachments */}
                    {hasAttachments && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] flex items-center gap-1.5">
                          <Download className="w-3.5 h-3.5 text-[#1e3f53]" />
                          Arquivos & Materiais para Download
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {content.attachments!.map((att, idx) => (
                            <a
                              key={idx}
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-3 bg-white hover:bg-[#1e3f53]/5 border border-[#1e3f53]/20 rounded-xl flex items-center justify-between gap-2 text-xs text-[#1e3f53] transition-colors group"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <FileDown className="w-4 h-4 text-[#1e3f53] shrink-0" />
                                <span className="font-semibold truncate">{att.name}</span>
                                {att.size && <span className="text-[10px] text-[#1e3f53]/60">({att.size})</span>}
                              </div>
                              <Download className="w-3.5 h-3.5 text-[#1e3f53]/60 group-hover:text-[#1e3f53] shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Practical Activity Prompt */}
                    {content.activityPrompt && (
                      <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-2 text-xs text-amber-950">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                            <GraduationCap className="w-4 h-4 text-amber-800" />
                            Atividade Prática Proposta
                          </span>
                          {content.activityDeadline && (
                            <span className="font-mono text-[10px] bg-amber-100/80 px-2 py-0.5 rounded border border-amber-300">
                              Prazo: {content.activityDeadline.split('-').reverse().join('/')}
                            </span>
                          )}
                        </div>
                        <p className="leading-relaxed">{content.activityPrompt}</p>
                      </div>
                    )}

                    {/* External Links */}
                    {hasExternalLinks && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1e3f53] flex items-center gap-1.5">
                          <ExternalLink className="w-3.5 h-3.5 text-[#1e3f53]" />
                          Leituras & Links Recomendados
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {content.externalLinks!.map((lnk, idx) => (
                            <a
                              key={idx}
                              href={lnk.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f1f1f1] hover:bg-[#1e3f53]/10 border border-[#1e3f53]/15 text-[#1e3f53] text-xs rounded-xl font-medium transition-colors"
                            >
                              <span>{lnk.title}</span>
                              <ArrowUpRight className="w-3 h-3 text-[#1e3f53]/60" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ======================================================== */
        /* VIEW B: SIDE-BY-SIDE (CALENDÁRIO DE AULAS + MATÉRIAS)   */
        /* ======================================================== */
        <div className="space-y-8">
          {/* Top Banner */}
          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 sm:p-8">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
              Ambiente de Aprendizagem · Plano Diretor
            </span>
            <h1 className="text-2xl font-bold text-[#1e3f53]">
              Conteúdos & Aulas em Grupo
            </h1>
            <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl leading-relaxed">
              Acompanhe o cronograma de encontros ao vivo com links de acesso e explore as matérias do programa de mentoria para acessar gravações, materiais didáticos e atividades práticas.
            </p>
          </div>

          {/* Side-by-Side (or stacked on mobile) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* COLUMN 1: CALENDÁRIO DE AULAS (5 cols on lg) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#1e3f53]" />
                  <h2 className="text-base font-bold text-[#1e3f53]">
                    Calendário de Aulas
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#1e3f53]/60">
                  {events.length} aula(s)
                </span>
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                  Carregando cronograma de aulas...
                </div>
              ) : events.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                  Nenhuma aula agendada no momento.
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[600px] overflow-y-auto pr-1">
                  {sortedEvents.map((evt) => (
                    <div
                      key={evt.id}
                      className="p-4 bg-[#f1f1f1]/40 hover:bg-[#f1f1f1]/80 border border-[#1e3f53]/15 rounded-xl space-y-2.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 bg-[#1e3f53] text-white rounded text-[10px] font-bold">
                          {evt.status || 'Confirmado'}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs font-mono text-[#1e3f53]/80">
                          <Calendar className="w-3.5 h-3.5 text-[#1e3f53]" />
                          <span>{evt.date.split('-').reverse().join('/')}</span>
                          <span>·</span>
                          <Clock className="w-3.5 h-3.5 text-[#1e3f53]" />
                          <span>{evt.startTime} às {evt.endTime}</span>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-bold text-[#1e3f53] leading-snug">
                          {evt.title}
                        </h3>
                        {evt.description && (
                          <p className="text-[11px] text-[#1e3f53]/70 mt-1 line-clamp-2 leading-relaxed">
                            {evt.description}
                          </p>
                        )}
                      </div>

                      {evt.meetUrl && (
                        <div className="pt-2 border-t border-[#1e3f53]/10">
                          <a
                            href={evt.meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 w-full py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl transition-colors"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Acessar Sala de Aula Ao Vivo</span>
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* COLUMN 2: MATÉRIAS (7 cols on lg) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[#1e3f53]" />
                  <h2 className="text-base font-bold text-[#1e3f53]">
                    Matérias do Programa
                  </h2>
                </div>

                {isAdmin && (
                  <button
                    onClick={() => setShowAddCourse(true)}
                    className="px-3 py-1.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nova Matéria</span>
                  </button>
                )}
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                  Carregando matérias...
                </div>
              ) : courses.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                  Nenhuma matéria cadastrada.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {courses.map((crs) => (
                    <button
                      key={crs.id}
                      onClick={() => handleSelectCourse(crs)}
                      className="p-5 bg-white hover:bg-[#f1f1f1]/40 border border-[#1e3f53]/15 hover:border-[#1e3f53]/40 rounded-2xl text-left transition-all flex flex-col justify-between group cursor-pointer shadow-2xs hover:shadow-xs space-y-3"
                    >
                      <div className="space-y-2">
                        <div className="w-9 h-9 rounded-xl bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white transition-colors flex items-center justify-center">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <h3 className="font-bold text-xs text-[#1e3f53] leading-snug">
                          {crs.title}
                        </h3>
                        <p className="text-[11px] text-[#1e3f53]/70 line-clamp-2 leading-relaxed">
                          {crs.description || 'Clique para visualizar materiais didáticos, vídeos e apostilas.'}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between text-xs font-semibold text-[#1e3f53]">
                        <span>Acessar Matéria</span>
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: NOVA MATÉRIA (ADMIN) */}
      {/* ======================================================== */}
      {showAddCourse && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <h3 className="text-sm font-bold text-[#1e3f53]">Criar Nova Matéria</h3>
              <button
                onClick={() => setShowAddCourse(false)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Título da Matéria</label>
                <input
                  type="text"
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Ex.: Masterclass de Ilustração e Narrativa Visual"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">Descrição</label>
                <textarea
                  rows={3}
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                  placeholder="Objetivos pedagógicos e conteúdo da matéria..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
                />
              </div>
            </div>
            <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end gap-2 text-xs">
              <button
                onClick={() => setShowAddCourse(false)}
                className="px-4 py-2 border border-[#1e3f53]/20 rounded-xl text-[#1e3f53]"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateCourse}
                className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white font-medium rounded-xl"
              >
                Criar Matéria
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
