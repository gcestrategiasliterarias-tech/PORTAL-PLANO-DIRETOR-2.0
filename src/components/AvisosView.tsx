import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { Notice } from '../types/index.ts';
import { Bell, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';

export function AvisosView() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [notices, setNotices] = useState<Notice[]>([]);
  const [showAddNotice, setShowAddNotice] = useState(false);
  const [nTitle, setNTitle] = useState('');
  const [nMessage, setNMessage] = useState('');
  const [nPriority, setNPriority] = useState<'Baixa' | 'Média' | 'Alta' | 'Urgente'>('Média');
  const [feedback, setFeedback] = useState('');

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  useEffect(() => {
    async function loadNotices() {
      try {
        const data = await api.getNotices();
        setNotices(data);
      } catch (err) {
        console.error('Erro ao carregar avisos:', err);
      }
    }
    loadNotices();
  }, []);

  const handleCreateNotice = async () => {
    if (!nTitle.trim() || !nMessage.trim()) {
      alert('Título e mensagem são obrigatórios.');
      return;
    }
    try {
      const newNotice = await api.createNotice({
        title: nTitle.trim(),
        message: nMessage.trim(),
        priority: nPriority,
        targetUserIds: 'all',
        published: true,
      });
      setNotices([newNotice, ...notices]);
      setShowAddNotice(false);
      setNTitle('');
      setNMessage('');
      showFeedback('Aviso publicado com sucesso!');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (!confirm('Deseja realmente excluir este aviso?')) return;
    try {
      await api.deleteNotice(id);
      setNotices(notices.filter((n) => n.id !== id));
      showFeedback('Aviso excluído.');
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1e3f53]/15 pb-5">
        <div>
          <h1 className="text-xl font-bold text-[#1e3f53] tracking-tight">Mural de Avisos & Comunicados</h1>
          <p className="text-xs text-[#1e3f53]/70 mt-1">
            Orientações gerais, prazos e informes oficiais da coordenação da mentoria
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddNotice(!showAddNotice)}
            className="px-3.5 py-2 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Publicar Comunicado</span>
          </button>
        )}
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Admin Publish Form */}
      {isAdmin && showAddNotice && (
        <div className="bg-white p-5 rounded-2xl border border-[#1e3f53]/15 space-y-3">
          <h3 className="text-xs font-bold text-[#1e3f53] uppercase tracking-wide">Novo Comunicado</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Título do Aviso *</label>
              <input
                type="text"
                required
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
                placeholder="Ex.: Prazo para entrega do Checkpoint do mês"
                className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Prioridade</label>
              <select
                value={nPriority}
                onChange={(e) => setNPriority(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
              >
                <option value="Baixa">Baixa</option>
                <option value="Média">Média</option>
                <option value="Alta">Alta</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#1e3f53] mb-1">Mensagem Completa *</label>
            <textarea
              rows={4}
              required
              value={nMessage}
              onChange={(e) => setNMessage(e.target.value)}
              placeholder="Digite o texto do comunicado..."
              className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddNotice(false)}
              className="px-3 py-1.5 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleCreateNotice}
              className="px-4 py-1.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040]"
            >
              Publicar
            </button>
          </div>
        </div>
      )}

      {/* Notices List */}
      <div className="space-y-4">
        {notices.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-12 text-center">
            <Bell className="w-10 h-10 text-[#1e3f53]/30 mx-auto mb-3" />
            <p className="text-sm font-semibold text-[#1e3f53]">Nenhum comunicado publicado</p>
            <p className="text-xs text-[#1e3f53]/70 mt-1 max-w-sm mx-auto">
              Quando a equipe emitir novos informes sobre encontros ou prazos, eles aparecerão aqui.
            </p>
          </div>
        ) : (
          notices.map((notice) => (
            <div
              key={notice.id}
              className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#1e3f53]">
                    Prioridade: {notice.priority}
                  </span>
                  <span className="text-[10px] text-[#1e3f53]/60">
                    · Publicado em {notice.createdAt.split('T')[0]} por {notice.authorName}
                  </span>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => handleDeleteNotice(notice.id)}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Excluir
                  </button>
                )}
              </div>

              <h3 className="text-base font-bold text-[#1e3f53]">{notice.title}</h3>

              <div className="text-xs text-[#1e3f53]/90 leading-relaxed whitespace-pre-line bg-[#f1f1f1]/40 p-4 rounded-xl border border-[#1e3f53]/10">
                {notice.message}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
