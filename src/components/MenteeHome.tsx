import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import type { CalendarEvent, Notice } from '../types/index.ts';
import type { ActiveTab } from './Navbar.tsx';
import {
  FolderKanban,
  Megaphone,
  BookMarked,
  Users2,
  GraduationCap,
  Calendar,
  Clock,
  Video,
  ChevronRight,
  Bell,
  ArrowUpRight,
} from 'lucide-react';

interface MenteeHomeProps {
  onNavigate: (tab: ActiveTab) => void;
}

export function MenteeHome({ onNavigate }: MenteeHomeProps) {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [eventsData, noticesData] = await Promise.all([
          api.getEvents(),
          api.getNotices(),
        ]);
        setEvents(eventsData);
        setNotices(noticesData);
      } catch (err) {
        console.error('Erro ao carregar dados da página inicial:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const upcomingEvents = events
    .filter((e) => e.status !== 'Cancelado' && e.status !== 'Realizado')
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`))
    .slice(0, 4);

  const recentNotices = notices.slice(0, 3);

  const mainModules = [
    {
      id: 'gestao' as ActiveTab,
      title: '1. Gestão',
      desc: 'Portfólio profissional, modelos de contratos e galeria de fotos.',
      icon: FolderKanban,
    },
    {
      id: 'marketing' as ActiveTab,
      title: '2. Marketing',
      desc: 'Manual de marca, calendários editoriais, banco de referências, ideias e IA Editorial.',
      icon: Megaphone,
    },
    {
      id: 'escrita' as ActiveTab,
      title: '3. Escrita',
      desc: 'Livros publicados, projetos em andamento e previsibilidade de publicação.',
      icon: BookMarked,
    },
    {
      id: 'mentorias' as ActiveTab,
      title: '4. Mentorias Individuais',
      desc: 'Histórico de devolutivas, checkpoints de evolução, agendamentos, tarefas e metas.',
      icon: Users2,
    },
    {
      id: 'aulas' as ActiveTab,
      title: '5. Aulas em Grupo',
      desc: 'Ambiente de aprendizagem com matérias, oficinas de escrita, materiais e cronograma.',
      icon: GraduationCap,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Personalized Welcome Banner */}
      <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-6 sm:p-8">
        <div className="max-w-3xl">
          <span className="text-xs font-semibold text-[#1e3f53]/70 uppercase tracking-widest block mb-1">
            Plano Diretor · Mentoria Literária
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1e3f53] tracking-tight">
            Olá, {user?.fullName}! Bem-vindo ao teu espaço de desenvolvimento literário.
          </h1>
          <p className="mt-2 text-sm text-[#1e3f53]/80 leading-relaxed">
            Este é o seu portal integrado para acompanhar seus projetos editoriais, planejar seus conteúdos, acessar suas devolutivas personalizadas e participar das aulas da GC Estratégias Literárias.
          </p>
        </div>
      </div>

      {/* Five Main Areas Cards */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53] mb-4">
          Áreas do Programa
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {mainModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => onNavigate(mod.id)}
                className="bg-white hover:bg-[#f1f1f1]/40 border border-[#1e3f53]/15 hover:border-[#1e3f53]/40 rounded-2xl p-5 text-left transition-all group flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white transition-colors flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-sm text-[#1e3f53] mb-1.5 group-hover:text-[#1e3f53]">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-[#1e3f53]/70 line-clamp-3 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#1e3f53]/10 flex items-center justify-between text-xs font-medium text-[#1e3f53]">
                  <span>Acessar</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid: Próximos Compromissos & Avisos Recentes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Próximos Compromissos (2 Columns) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#1e3f53]" />
              Próximos Compromissos
            </h2>
            <button
              onClick={() => onNavigate('aulas')}
              className="text-xs text-[#1e3f53]/80 hover:text-[#1e3f53] hover:underline font-medium cursor-pointer"
            >
              Ver calendário completo
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5">
            {loading ? (
              <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                Carregando compromissos...
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="py-8 text-center">
                <Calendar className="w-8 h-8 text-[#1e3f53]/30 mx-auto mb-2" />
                <p className="text-xs text-[#1e3f53]/80 font-medium">
                  Não há compromissos próximos registrados.
                </p>
                <p className="text-[11px] text-[#1e3f53]/60 mt-1">
                  Novas aulas e mentorias agendadas aparecerão automaticamente aqui.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#1e3f53]/10">
                {upcomingEvents.map((evt) => (
                  <div key={evt.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#1e3f53]">
                          {evt.title}
                        </span>
                        <span className="text-[10px] text-[#1e3f53]/60">
                          · {evt.host}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-[#1e3f53]/70">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {evt.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {evt.startTime} - {evt.endTime}
                        </span>
                      </div>
                      {evt.description && (
                        <p className="text-[11px] text-[#1e3f53]/70 line-clamp-1">
                          {evt.description}
                        </p>
                      )}
                    </div>

                    {evt.meetUrl && (
                      <a
                        href={evt.meetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-lg shrink-0 transition-colors"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Acessar Sala</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Avisos Recentes (1 Column) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1e3f53] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1e3f53]" />
              Avisos Recentes
            </h2>
            <button
              onClick={() => onNavigate('avisos')}
              className="text-xs text-[#1e3f53]/80 hover:text-[#1e3f53] hover:underline font-medium cursor-pointer"
            >
              Histórico
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#1e3f53]/15 p-5">
            {loading ? (
              <div className="py-8 text-center text-xs text-[#1e3f53]/60">
                Carregando avisos...
              </div>
            ) : recentNotices.length === 0 ? (
              <div className="py-8 text-center">
                <Bell className="w-8 h-8 text-[#1e3f53]/30 mx-auto mb-2" />
                <p className="text-xs text-[#1e3f53]/80 font-medium">
                  Nenhum comunicado no momento.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#1e3f53]/10">
                {recentNotices.map((notice) => (
                  <div
                    key={notice.id}
                    onClick={() => setSelectedNotice(notice)}
                    className="py-3.5 first:pt-0 last:pb-0 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-[#1e3f53] group-hover:underline">
                        {notice.title}
                      </span>
                      <span className="text-[10px] text-[#1e3f53]/60 shrink-0">
                        {notice.createdAt.split('T')[0]}
                      </span>
                    </div>
                    <p className="text-xs text-[#1e3f53]/70 line-clamp-2 leading-relaxed">
                      {notice.message}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[#1e3f53]/60">
                      <span>Prioridade: {notice.priority}</span>
                      <span className="text-[#1e3f53] font-medium group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                        Ler completo →
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Notice Detail Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative">
            <div className="flex items-start justify-between pb-3 border-b border-[#1e3f53]/10 mb-4">
              <div>
                <span className="text-[10px] text-[#1e3f53]/60 block mb-0.5">
                  Publicado em {selectedNotice.createdAt.split('T')[0]} · Por {selectedNotice.authorName}
                </span>
                <h3 className="text-base font-bold text-[#1e3f53]">{selectedNotice.title}</h3>
                <span className="text-xs text-[#1e3f53]/70">Prioridade: {selectedNotice.priority}</span>
              </div>
              <button
                onClick={() => setSelectedNotice(null)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-[#1e3f53]/90 leading-relaxed whitespace-pre-line mb-6 max-h-80 overflow-y-auto">
              {selectedNotice.message}
            </div>

            {selectedNotice.attachments && selectedNotice.attachments.length > 0 && (
              <div className="mb-4 pt-3 border-t border-[#1e3f53]/10">
                <span className="text-[11px] font-semibold text-[#1e3f53] block mb-2">Anexos:</span>
                <div className="space-y-1.5">
                  {selectedNotice.attachments.map((att, i) => (
                    <a
                      key={i}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#1e3f53] hover:underline bg-[#f1f1f1] px-3 py-1.5 rounded-lg border border-[#1e3f53]/15"
                    >
                      <span>📎 {att.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedNotice(null)}
                className="px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
