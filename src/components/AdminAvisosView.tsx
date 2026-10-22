import { useState, useEffect } from 'react';
import { api } from '../lib/api.ts';
import type { Notice, UserPublicProfile } from '../types/index.ts';
import {
  Bell,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
  Eye,
  EyeOff,
  Search,
} from 'lucide-react';

export function AdminAvisosView() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [mentees, setMentees] = useState<UserPublicProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formPriority, setFormPriority] = useState<'Baixa' | 'Média' | 'Alta' | 'Urgente'>('Média');
  const [formPublished, setFormPublished] = useState(true); // Status: Publicado vs Rascunho
  const [formTargetType, setFormTargetType] = useState<'all' | 'specific'>('all');
  const [formSelectedUsers, setFormSelectedUsers] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const showNotification = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [allNotices, allUsers] = await Promise.all([
        api.getNotices(),
        api.getAdminUsers(),
      ]);
      setNotices(allNotices);
      setMentees(allUsers.filter((u) => u.role === 'mentee'));
    } catch (err) {
      console.error('Erro ao carregar avisos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingNotice(null);
    setFormTitle('');
    setFormMessage('');
    setFormPriority('Média');
    setFormPublished(true);
    setFormTargetType('all');
    setFormSelectedUsers([]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (notice: Notice) => {
    setEditingNotice(notice);
    setFormTitle(notice.title);
    setFormMessage(notice.message);
    setFormPriority(notice.priority || 'Média');
    setFormPublished(notice.published);
    if (notice.targetUserIds === 'all') {
      setFormTargetType('all');
      setFormSelectedUsers([]);
    } else {
      setFormTargetType('specific');
      setFormSelectedUsers(Array.isArray(notice.targetUserIds) ? notice.targetUserIds : []);
    }
    setIsModalOpen(true);
  };

  const handleSaveNotice = async () => {
    if (!formTitle.trim() || !formMessage.trim()) {
      alert('Por favor, informe o título e o conteúdo do aviso.');
      return;
    }

    if (formTargetType === 'specific' && formSelectedUsers.length === 0) {
      alert('Selecione pelo menos um mentorado ou marque "Todos os mentorados".');
      return;
    }

    setIsSaving(true);
    try {
      const targetUserIds = formTargetType === 'all' ? 'all' : formSelectedUsers;

      if (editingNotice) {
        await api.updateNotice(editingNotice.id, {
          title: formTitle.trim(),
          message: formMessage.trim(),
          priority: formPriority,
          published: formPublished,
          targetUserIds,
        });
        showNotification('Aviso atualizado com sucesso!');
      } else {
        await api.createNotice({
          title: formTitle.trim(),
          message: formMessage.trim(),
          priority: formPriority,
          published: formPublished,
          targetUserIds,
        });
        showNotification('Novo comunicado cadastrado!');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar comunicado.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (!confirm('Deseja realmente excluir este aviso?')) return;
    try {
      await api.deleteNotice(id);
      showNotification('Aviso excluído.');
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Erro ao excluir aviso.');
    }
  };

  const toggleUserSelection = (userId: string) => {
    if (formSelectedUsers.includes(userId)) {
      setFormSelectedUsers(formSelectedUsers.filter((id) => id !== userId));
    } else {
      setFormSelectedUsers([...formSelectedUsers, userId]);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p) {
      case 'Urgente':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Alta':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Média':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const filteredNotices = notices.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#1e3f53]/70 block mb-1">
            Comunicação Oficial · Plano Diretor
          </span>
          <h1 className="text-2xl font-bold text-[#1e3f53]">
            Gerenciamento de Avisos
          </h1>
          <p className="text-xs text-[#1e3f53]/80 mt-1 max-w-2xl">
            Crie comunicados institucionais, avisos de prazos e recados para os mentorados. Mentorados visualizam apenas comunicados com status <strong>Publicado</strong>.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="px-4 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Novo Aviso</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Search and Summary */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#1e3f53]/50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título ou mensagem..."
            className="w-full pl-9 pr-3.5 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
          />
        </div>

        <div className="flex items-center gap-4 text-xs text-[#1e3f53]/70 font-medium">
          <span>{notices.filter((n) => n.published).length} publicado(s)</span>
          <span>·</span>
          <span>{notices.filter((n) => !n.published).length} rascunho(s)</span>
        </div>
      </div>

      {/* Notices List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center text-xs text-[#1e3f53]/60">
          Carregando avisos...
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#1e3f53]/40 mx-auto" />
          <h3 className="text-sm font-bold text-[#1e3f53]">Nenhum aviso encontrado</h3>
          <p className="text-xs text-[#1e3f53]/70">
            Cadastre o primeiro comunicado clicando no botão acima.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredNotices.map((notice) => (
            <div
              key={notice.id}
              className={`bg-white rounded-2xl border p-5 transition-all space-y-3 ${
                notice.published
                  ? 'border-[#1e3f53]/15 hover:border-[#1e3f53]/35'
                  : 'border-dashed border-[#1e3f53]/30 bg-[#f1f1f1]/30'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1e3f53]/10">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Status Badge: Publicado vs Rascunho */}
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 ${
                      notice.published
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {notice.published ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{notice.published ? 'Publicado' : 'Rascunho'}</span>
                  </span>

                  {/* Priority Badge */}
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getPriorityBadge(notice.priority)}`}>
                    Prioridade {notice.priority}
                  </span>

                  {/* Audience Badge */}
                  <span className="px-2 py-0.5 bg-[#f1f1f1] border border-[#1e3f53]/15 rounded-md text-[10px] font-medium text-[#1e3f53]/80">
                    {notice.targetUserIds === 'all'
                      ? 'Todos os mentorados'
                      : `${Array.isArray(notice.targetUserIds) ? notice.targetUserIds.length : 1} mentorado(s) específico(s)`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-[#1e3f53]/60">
                    {notice.createdAt.split('T')[0].split('-').reverse().join('/')}
                  </span>
                  <button
                    onClick={() => handleOpenEditModal(notice)}
                    title="Editar aviso"
                    className="p-1.5 text-[#1e3f53]/70 hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteNotice(notice.id)}
                    title="Excluir aviso"
                    className="p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#1e3f53] mb-1">{notice.title}</h3>
                <p className="text-xs text-[#1e3f53]/80 leading-relaxed whitespace-pre-line">
                  {notice.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: CRIAR / EDITAR AVISO */}
      {/* ======================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative my-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <div>
                <h3 className="text-base font-bold text-[#1e3f53]">
                  {editingNotice ? 'Editar Aviso' : 'Criar Novo Aviso'}
                </h3>
                <p className="text-xs text-[#1e3f53]/70">
                  Defina o conteúdo, a prioridade e o status de publicação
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
              {/* Título */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Título do Aviso <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Prazo para entrega do Capítulo 03 da Oficina de Escrita"
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                />
              </div>

              {/* Mensagem */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1">
                  Conteúdo / Mensagem do Aviso <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  placeholder="Escreva a mensagem clara e detalhada para os mentorados..."
                  className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53] leading-relaxed"
                />
              </div>

              {/* Prioridade e Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Prioridade do Aviso <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    <option value="Baixa">Baixa</option>
                    <option value="Média">Média</option>
                    <option value="Alta">Alta</option>
                    <option value="Urgente">Urgente</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#1e3f53] mb-1">
                    Status do Aviso <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formPublished ? 'true' : 'false'}
                    onChange={(e) => setFormPublished(e.target.value === 'true')}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    <option value="true">Publicado (Visível para os mentorados)</option>
                    <option value="false">Rascunho (Apenas equipe visualiza)</option>
                  </select>
                </div>
              </div>

              {/* Público-alvo */}
              <div>
                <label className="block font-semibold text-[#1e3f53] mb-1.5">
                  Público-alvo <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-4 mb-2">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-[#1e3f53]">
                    <input
                      type="radio"
                      name="targetType"
                      checked={formTargetType === 'all'}
                      onChange={() => setFormTargetType('all')}
                      className="accent-[#1e3f53]"
                    />
                    <span>Todos os mentorados</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-medium text-[#1e3f53]">
                    <input
                      type="radio"
                      name="targetType"
                      checked={formTargetType === 'specific'}
                      onChange={() => setFormTargetType('specific')}
                      className="accent-[#1e3f53]"
                    />
                    <span>Mentorados específicos</span>
                  </label>
                </div>

                {/* Specific mentees list */}
                {formTargetType === 'specific' && (
                  <div className="max-h-36 overflow-y-auto p-2.5 bg-[#f1f1f1]/60 rounded-xl border border-[#1e3f53]/15 space-y-1">
                    {mentees.map((m) => (
                      <label
                        key={m.id}
                        className="flex items-center gap-2 p-1.5 hover:bg-white rounded-lg cursor-pointer text-xs text-[#1e3f53]"
                      >
                        <input
                          type="checkbox"
                          checked={formSelectedUsers.includes(m.id)}
                          onChange={() => toggleUserSelection(m.id)}
                          className="accent-[#1e3f53] rounded"
                        />
                        <span className="font-medium">{m.fullName}</span>
                        <span className="text-[10px] text-[#1e3f53]/60">({m.specialty || 'Mentorado'})</span>
                      </label>
                    ))}
                  </div>
                )}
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
                onClick={handleSaveNotice}
                disabled={isSaving}
                className="px-4 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSaving ? 'Salvando...' : editingNotice ? 'Atualizar Aviso' : 'Salvar Aviso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
