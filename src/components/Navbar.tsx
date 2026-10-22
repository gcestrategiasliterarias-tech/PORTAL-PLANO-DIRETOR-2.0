import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  LogOut,
  User as UserIcon,
  Home,
  Megaphone,
  Users2,
  GraduationCap,
  Sparkles,
  Calendar,
  BookOpen,
  Lightbulb,
  FileCheck,
  Compass,
  BookMarked,
  FolderKanban,
  FileText,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

export type ActiveTab =
  | 'home'
  | 'avisos'
  | 'mentorias'
  | 'aulas'
  | 'marketing'
  | 'escrita'
  | 'gestao'
  // Admin tabs
  | 'admin_overview'
  | 'admin_mentees'
  | 'admin_approvals'
  | 'admin_notices'
  | 'admin_classes'
  | 'admin_content'
  | 'admin_proposals'
  | 'admin_references';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab, subTab?: string) => void;
  onOpenTerms?: () => void;
}

/**
 * Three Horizontal Lines Icon (Standard Hamburger Icon)
 * Composed strictly of three clean horizontal lines without text or extra elements.
 */
export function ThreeHorizontalLinesIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function Navbar({ activeTab, onSelectTab, onOpenTerms }: NavbarProps) {
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside or escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    }

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  if (!user) return null;

  const isAdmin = user.role === 'admin';

  // Handler to navigate and close secondary menu
  const handleSecondarySelect = (tab: ActiveTab, subTab?: string) => {
    onSelectTab(tab, subTab);
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#1e3f53]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 sm:gap-8 h-16">
          {/* Zone 1: Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => onSelectTab(isAdmin ? 'admin_overview' : 'home')}
              className="text-left group cursor-pointer"
            >
              <div className="text-base font-bold tracking-tight text-[#1e3f53] whitespace-nowrap">
                Plano Diretor
              </div>
              <div className="text-[10px] uppercase tracking-wider text-[#1e3f53]/70 font-semibold -mt-0.5">
                GC Estratégias Literárias
              </div>
            </button>
          </div>

          {/* Zone 2: Primary navigation links */}
          {/* Requirement 1: Removed top horizontal menu for mentees completely */}
          {/* Requirement 2: For team/admin users, strictly these 4 options in this order:
              1. Visão Geral, 2. Mentorados, 3. Aprovações, 4. Avisos */}
          {isAdmin && (
            <nav className="hidden md:flex items-center gap-1 overflow-x-auto py-1 scrollbar-none">
              <button
                onClick={() => onSelectTab('admin_overview')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'admin_overview'
                    ? 'bg-[#1e3f53] text-white'
                    : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                }`}
              >
                Visão Geral
              </button>
              <button
                onClick={() => onSelectTab('admin_mentees')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'admin_mentees'
                    ? 'bg-[#1e3f53] text-white'
                    : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                }`}
              >
                Mentorados
              </button>
              <button
                onClick={() => onSelectTab('admin_approvals')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'admin_approvals'
                    ? 'bg-[#1e3f53] text-white'
                    : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                }`}
              >
                Aprovações
              </button>
              <button
                onClick={() => onSelectTab('admin_notices')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === 'admin_notices'
                    ? 'bg-[#1e3f53] text-white'
                    : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
                }`}
              >
                Avisos
              </button>
            </nav>
          )}

          {/* Zone 3: User profile, Secondary Menu Button, Logout */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* User details */}
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-semibold text-[#1e3f53] truncate max-w-[150px]">
                {user.fullName}
              </span>
              <span className="text-[10px] text-[#1e3f53]/70 font-medium">
                {isAdmin ? 'Equipe GC' : user.specialty || 'Mentorado(a)'}
              </span>
            </div>

            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-[#1e3f53]/10 text-[#1e3f53] flex items-center justify-center font-bold text-xs shrink-0 border border-[#1e3f53]/20">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <UserIcon className="w-4 h-4" />
              )}
            </div>

            {/* SECONDARY MENU TRIGGER (Three Horizontal Lines ONLY, no text or extra elements) */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Menu de navegação"
                aria-expanded={isMenuOpen}
                className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                  isMenuOpen
                    ? 'bg-[#1e3f53] text-white border-[#1e3f53]'
                    : 'text-[#1e3f53] hover:text-[#1e3f53] hover:bg-[#1e3f53]/10 border-[#1e3f53]/20 bg-white'
                }`}
              >
                <ThreeHorizontalLinesIcon className="w-5 h-5" />
              </button>

              {/* Secondary Navigation Dropdown (works seamlessly on desktop & mobile) */}
              {isMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#1e3f53]/20 shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                  {/* Dropdown Header */}
                  <div className="px-4 py-2.5 border-b border-[#1e3f53]/10 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#1e3f53]/60 block">
                        Menu do Portal
                      </span>
                      <span className="text-xs font-bold text-[#1e3f53]">
                        {isAdmin ? 'Coordenação da Equipe' : 'Navegação do Mentorado'}
                      </span>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" title="Conectado" />
                  </div>

                  {/* Dropdown Options */}
                  <div className="py-1 max-h-[75vh] overflow-y-auto">
                    {!isAdmin ? (
                      // MENTEE NAVIGATION (Exclusively inside Secondary Menu):
                      // 1. Início
                      // 2. Avisos
                      // 3. Minhas Mentorias
                      // 4. Aulas em Grupo
                      // 5. Marketing & Calendário Editorial (+ atalhos)
                      // 6. Escrita & Originais
                      // 7. Gestão & Carreira
                      <>
                        <button
                          onClick={() => handleSecondarySelect('home')}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Home className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Início</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Painel geral e visão do programa</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('avisos')}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Megaphone className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Avisos</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Comunicados e atualizações da coordenação</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('mentorias')}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Users2 className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Minhas Mentorias</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Devolutivas, tarefas, metas e agendamentos</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('aulas')}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <GraduationCap className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Aulas em Grupo</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Encontros coletivos, oficinas e gravações</div>
                          </div>
                        </button>

                        <div className="my-1 border-t border-[#1e3f53]/10" />

                        <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1e3f53]/50">
                          Marketing & Calendário
                        </div>

                        <button
                          onClick={() => handleSecondarySelect('marketing', 'calendario')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group pl-6"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Calendar className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Meu Calendário Editorial</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Visão mensal e lista de postagens</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('marketing', 'proposta')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group pl-6"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <FileCheck className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Proposta da Equipe</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Sugestões estratégicas da coordenação</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('marketing', 'referencias')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group pl-6"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <BookOpen className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Base de Referências</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Inspirações e links úteis</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('marketing', 'ideias')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group pl-6"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Lightbulb className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Bloco de Ideias</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Anotações e insights criativos</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('marketing', 'manual')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group pl-6"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Compass className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Manual de Marca</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Identidade e diretrizes visuais</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('marketing', 'ia_editorial')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group pl-6"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Sparkles className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">IA Editorial</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Sugestões de temas e roteiros</div>
                          </div>
                        </button>

                        <div className="my-1 border-t border-[#1e3f53]/10" />

                        <button
                          onClick={() => handleSecondarySelect('escrita')}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <BookMarked className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Escrita & Originais</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Projetos literários e pareceres</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('gestao')}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <FolderKanban className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Gestão & Carreira</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Modelos de contratos e portfólio</div>
                          </div>
                        </button>
                      </>
                    ) : (
                      // TEAM / ADMIN SECONDARY NAVIGATION:
                      // Preserved areas accessible from secondary menu
                      <>
                        <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1e3f53]/50">
                          Navegação Principal
                        </div>

                        <button
                          onClick={() => handleSecondarySelect('admin_overview')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Home className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Visão Geral</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Painel de métricas e coordenação</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('admin_mentees')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Users2 className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Mentorados</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Lista de participantes e visão 360°</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('admin_approvals')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Aprovações</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Moderação de cadastros pendentes</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('admin_notices')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Megaphone className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Avisos</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Gerenciador de comunicados</div>
                          </div>
                        </button>

                        <div className="my-1 border-t border-[#1e3f53]/10" />

                        <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1e3f53]/50">
                          Módulos Preservados da Equipe
                        </div>

                        <button
                          onClick={() => handleSecondarySelect('admin_classes')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <GraduationCap className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Calendário de Aulas</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Agendamentos e oficinas coletivas</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('admin_content')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <FileText className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Matérias & Conteúdos</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Gerenciador didático completo</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('admin_proposals')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <Calendar className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Proposta Editorial</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Grade mensal de sugestões</div>
                          </div>
                        </button>

                        <button
                          onClick={() => handleSecondarySelect('admin_references')}
                          className="w-full px-4 py-2 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-6 h-6 rounded-md bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <BookOpen className="w-3 h-3" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">Base de Referências</div>
                            <div className="text-[10px] text-[#1e3f53]/70">Banco de referências e links</div>
                          </div>
                        </button>
                      </>
                    )}

                    {/* Common section: Terms & LGPD */}
                    {onOpenTerms && (
                      <>
                        <div className="my-1 border-t border-[#1e3f53]/10" />
                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            onOpenTerms();
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#f1f1f1]/70 flex items-center gap-3 transition-colors cursor-pointer group"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#1e3f53]/10 text-[#1e3f53] group-hover:bg-[#1e3f53] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[#1e3f53]">
                              Termos de Uso e LGPD
                            </div>
                            <div className="text-[10px] text-[#1e3f53]/70">
                              Privacidade e segurança de dados
                            </div>
                          </div>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logout button */}
            <button
              onClick={() => logout()}
              title="Sair da conta"
              className="p-2 text-[#1e3f53]/70 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Primary Navigation Bar (Exclusively for Team / Equipe) */}
        {/* Requirement 1: Removed completely for mentees */}
        {/* Requirement 2: Displays strictly these 4 options in this order for team */}
        {isAdmin && (
          <div className="md:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-[#1e3f53]/10 scrollbar-none">
            <button
              onClick={() => onSelectTab('admin_overview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                activeTab === 'admin_overview' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
              }`}
            >
              Visão Geral
            </button>
            <button
              onClick={() => onSelectTab('admin_mentees')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                activeTab === 'admin_mentees' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
              }`}
            >
              Mentorados
            </button>
            <button
              onClick={() => onSelectTab('admin_approvals')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                activeTab === 'admin_approvals' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
              }`}
            >
              Aprovações
            </button>
            <button
              onClick={() => onSelectTab('admin_notices')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                activeTab === 'admin_notices' ? 'bg-[#1e3f53] text-white' : 'text-[#1e3f53]/80 hover:bg-[#1e3f53]/10'
              }`}
            >
              Avisos
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
