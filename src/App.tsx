import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LoginView } from './components/LoginView.tsx';
import { Navbar, type ActiveTab } from './components/Navbar.tsx';
import { MenteeHome } from './components/MenteeHome.tsx';
import { GestaoView } from './components/GestaoView.tsx';
import { MarketingView } from './components/MarketingView.tsx';
import { EscritaView } from './components/EscritaView.tsx';
import { MentoriasView } from './components/MentoriasView.tsx';
import { AulasView } from './components/AulasView.tsx';
import { AvisosView } from './components/AvisosView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { PropostaEditorialView } from './components/PropostaEditorialView.tsx';
import { BaseReferenciasView } from './components/BaseReferenciasView.tsx';
import { AdminAulasView } from './components/AdminAulasView.tsx';
import { AdminAvisosView } from './components/AdminAvisosView.tsx';
import { ShieldCheck, Sparkles } from 'lucide-react';

function MainPortal() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [marketingSubTab, setMarketingSubTab] = useState<
    'manual' | 'proposta' | 'calendario' | 'referencias' | 'ideias' | 'ia_editorial'
  >('calendario');
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Mandatory Requirement 1: On login / auth restore, mentees ALWAYS start at 'home' (Início)
  // Team / admin users start at 'admin_overview' (Visão Geral)
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        setActiveTab('admin_overview');
      } else {
        setActiveTab('home');
      }
    }
  }, [user?.id]);

  // If loading session check
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f1f1f1] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-3 border-[#1e3f53]/20 border-t-[#1e3f53] rounded-full animate-spin mb-4" />
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1e3f53]">
          Plano Diretor · Carregando Portal...
        </p>
      </div>
    );
  }

  // Mandatory First Screen: If not logged in, ALWAYS render LoginView
  if (!user) {
    return <LoginView />;
  }

  const isAdmin = user.role === 'admin';

  const handleSelectTab = (tab: ActiveTab, subTab?: string) => {
    setActiveTab(tab);
    if (tab === 'marketing' && subTab) {
      setMarketingSubTab(subTab as any);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f1f1] flex flex-col justify-between selection:bg-[#1e3f53] selection:text-white">
      <div>
        {/* Navigation Bar */}
        <Navbar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenTerms={() => setShowTermsModal(true)}
        />

        {/* Content Viewport */}
        <main className="transition-opacity duration-200">
          {/* Admin Views */}
          {isAdmin && (
            <>
              {activeTab === 'admin_overview' && <AdminDashboard initialView="overview" onNavigate={(tab) => handleSelectTab(tab)} />}
              {activeTab === 'admin_mentees' && <AdminDashboard initialView="mentees" onNavigate={(tab) => handleSelectTab(tab)} />}
              {activeTab === 'admin_approvals' && <AdminDashboard initialView="approvals" onNavigate={(tab) => handleSelectTab(tab)} />}
              {activeTab === 'admin_notices' && <AdminAvisosView />}
              {activeTab === 'admin_classes' && <AdminAulasView />}
              {activeTab === 'admin_content' && <AulasView />}
              {activeTab === 'admin_proposals' && <PropostaEditorialView />}
              {activeTab === 'admin_references' && <BaseReferenciasView />}
            </>
          )}

          {/* Mentee Views */}
          {!isAdmin && (
            <>
              {activeTab === 'home' && <MenteeHome onNavigate={(tab) => handleSelectTab(tab)} />}
              {activeTab === 'avisos' && <AvisosView />}
              {activeTab === 'mentorias' && <MentoriasView />}
              {activeTab === 'aulas' && <AulasView />}
              {activeTab === 'marketing' && <MarketingView initialSubTab={marketingSubTab} />}
              {activeTab === 'escrita' && <EscritaView />}
              {activeTab === 'gestao' && <GestaoView />}
            </>
          )}

          {/* Fallback if admin navigates to domain view */}
          {isAdmin && activeTab === 'home' && <AdminDashboard initialView="overview" />}
          {isAdmin && activeTab === 'gestao' && <GestaoView />}
          {isAdmin && activeTab === 'marketing' && <MarketingView initialSubTab={marketingSubTab} />}
          {isAdmin && activeTab === 'escrita' && <EscritaView />}
          {isAdmin && activeTab === 'mentorias' && <MentoriasView />}
          {isAdmin && activeTab === 'aulas' && <AulasView />}
          {isAdmin && activeTab === 'avisos' && <AvisosView />}
        </main>
      </div>

      {/* Discrete Brand Footer */}
      <footer className="mt-16 border-t border-[#1e3f53]/15 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#1e3f53]/70">
          <div>
            <span className="font-semibold text-[#1e3f53]">Plano Diretor</span> · GC Estratégias Literárias
            <span className="block text-[11px] text-[#1e3f53]/50 mt-0.5">
              Coordenação: Gisella Cassol & Milena Barlavento
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              onClick={() => setShowTermsModal(true)}
              className="hover:text-[#1e3f53] hover:underline cursor-pointer"
            >
              Termos de Uso e Privacidade (LGPD)
            </button>
            <span aria-hidden="true">·</span>
            <span>Ambiente Seguro</span>
          </div>
        </div>
      </footer>

      {/* LGPD and Terms of Service Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 relative max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10">
              <h3 className="text-sm font-bold text-[#1e3f53] uppercase tracking-wide">
                Termos de Uso e Política de Privacidade (LGPD)
              </h3>
              <button
                onClick={() => setShowTermsModal(false)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-[#1e3f53]/90 leading-relaxed space-y-3">
              <p>
                <strong>1. Objeto e Finalidade:</strong> O portal web do programa Plano Diretor é destinado ao acompanhamento pedagógico, estratégico e editorial dos autores e ilustradores mentorados pela GC Estratégias Literárias.
              </p>
              <p>
                <strong>2. Tratamento de Dados Pessoais (LGPD):</strong> Os dados cadastrais (nome completo, e-mail de recuperação, projetos literários, bibliografia e registros de mentoria) são tratados exclusivamente com o propósito de executar o programa de mentoria e fornecer suporte individualizado.
              </p>
              <p>
                <strong>3. Sigilo e Privacidade dos Originais:</strong> As ideias, textos em produção, sinopses, capítulos e devolutivas inseridos na plataforma são de propriedade intelectual exclusiva de seus respectivos autores e mantidos sob estrito sigilo pela equipe.
              </p>
              <p>
                <strong>4. Acesso e Credenciais:</strong> A senha de acesso é pessoal e intransferível. A liberação de contas depende de autorização prévia da equipe pedagógica.
              </p>
            </div>

            <div className="pt-3 border-t border-[#1e3f53]/10 flex justify-end">
              <button
                onClick={() => setShowTermsModal(false)}
                className="px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] cursor-pointer"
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

export default function App() {
  return (
    <AuthProvider>
      <MainPortal />
    </AuthProvider>
  );
}
