import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../lib/api.ts';
import { Eye, EyeOff, ShieldCheck, CheckCircle2, AlertCircle, Sparkles, KeyRound } from 'lucide-react';

interface LoginViewProps {
  onSuccess?: () => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const { login, register } = useAuth();

  // Login form state
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regSpecialty, setRegSpecialty] = useState<'Escritor(a)' | 'Ilustrador(a)' | 'Escritor(a) e Ilustrador(a)'>('Escritor(a)');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRecoveryEmail, setRegRecoveryEmail] = useState('');
  const [regInviteCode, setRegInviteCode] = useState('');
  const [regAcceptedTerms, setRegAcceptedTerms] = useState(false);
  const [regShowPassword, setRegShowPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Forgot password form state
  const [forgotFullName, setForgotFullName] = useState('');
  const [forgotRecoveryEmail, setForgotRecoveryEmail] = useState('');
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  // Handle Login
  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim() || !password) {
      setErrorMsg('Por favor, preencha seu nome completo e sua senha.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(fullName.trim(), password);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setErrorMsg(err.message || 'Falha na autenticação. Verifique suas credenciais.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Register
  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccessMsg('');

    if (!regFullName.trim()) {
      setRegError('Informe seu nome completo.');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('A senha deve conter pelo menos 6 caracteres.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('A confirmação de senha não confere com a senha digitada.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regRecoveryEmail.trim()) {
      setRegError('Informe o e-mail de recuperação.');
      return;
    }
    if (!emailRegex.test(regRecoveryEmail.trim())) {
      setRegError('Informe um e-mail de recuperação válido (exemplo: usuario@dominio.com).');
      return;
    }

    if (!regAcceptedTerms) {
      setRegError('É necessário aceitar os termos de uso e política de privacidade.');
      return;
    }

    setRegSubmitting(true);
    try {
      const res = await register({
        fullName: regFullName.trim(),
        password: regPassword,
        confirmPassword: regConfirmPassword,
        recoveryEmail: regRecoveryEmail.trim(),
        inviteCode: regInviteCode.trim() || undefined,
        specialty: regSpecialty,
      });
      setRegSuccessMsg(res.message);
      setRegFullName('');
      setRegPassword('');
      setRegConfirmPassword('');
      setRegRecoveryEmail('');
      setRegInviteCode('');
    } catch (err: any) {
      setRegError(err.message || 'Erro ao realizar cadastro.');
    } finally {
      setRegSubmitting(false);
    }
  };

  // Handle Forgot Password Request
  const handleForgotRequest = async (e: FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotMsg('');

    if (!forgotFullName.trim()) {
      setForgotError('Informe seu nome completo de cadastro.');
      return;
    }
    if (!forgotRecoveryEmail.trim()) {
      setForgotError('Informe o seu e-mail de recuperação cadastrado.');
      return;
    }

    setForgotSubmitting(true);
    try {
      const res = await api.forgotPassword(forgotFullName.trim(), forgotRecoveryEmail.trim());
      setForgotMsg(res.message);
      if (res.recoveryToken) {
        setRecoveryToken(res.recoveryToken);
        setForgotStep('reset');
      }
    } catch (err: any) {
      setForgotError(err.message || 'Erro ao solicitar recuperação.');
    } finally {
      setForgotSubmitting(false);
    }
  };

  // Handle Password Reset Execution
  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotMsg('');

    if (!recoveryToken || !newPassword) {
      setForgotError('Preencha todos os campos obrigatórios.');
      return;
    }
    if (newPassword.length < 6) {
      setForgotError('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setForgotError('A confirmação de senha não confere.');
      return;
    }

    setForgotSubmitting(true);
    try {
      const res = await api.resetPassword({
        token: recoveryToken,
        newPassword,
        confirmNewPassword,
      });
      setForgotMsg(res.message);
      setTimeout(() => {
        setShowForgotModal(false);
        setForgotStep('request');
        setForgotMsg('');
      }, 2500);
    } catch (err: any) {
      setForgotError(err.message || 'Falha ao redefinir senha.');
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f1f1] flex flex-col justify-center items-center px-4 py-8">
      {/* Brand Identity Header */}
      <div className="text-center mb-8 max-w-md">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1e3f53] text-[#f1f1f1] shadow-sm mb-4">
          <Sparkles className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1e3f53]">
          Plano Diretor
        </h1>
        <p className="text-xs uppercase tracking-widest text-[#1e3f53]/70 font-semibold mt-1">
          GC Estratégias Literárias
        </p>
        <p className="text-sm text-[#1e3f53]/80 mt-2">
          Portal de Mentoria para Escritores, Escritoras e Ilustradores
        </p>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#1e3f53]/15 shadow-sm p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-[#1e3f53] mb-1">
          Acesso ao Portal
        </h2>
        <p className="text-xs text-[#1e3f53]/70 mb-6">
          Entre com seu nome completo e a senha cadastrada
        </p>

        {errorMsg && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          {/* Nome de usuário */}
          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1.5"
            >
              Nome de usuário
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              placeholder="Digite seu nome completo"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-sm text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53] focus:border-transparent transition-all"
              required
            />
          </div>

          {/* Senha */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide"
              >
                Senha
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs text-[#1e3f53]/70 hover:text-[#1e3f53] hover:underline transition-colors"
              >
                Esqueci minha senha
              </button>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Sua senha de acesso"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 pr-11 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-sm text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53] focus:border-transparent transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1e3f53]/50 hover:text-[#1e3f53] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Primary Action Button: Entrar */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 bg-[#1e3f53] hover:bg-[#163040] active:bg-[#102330] text-white font-medium text-sm rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed mt-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Validando acesso...</span>
              </>
            ) : (
              <span>Entrar</span>
            )}
          </button>
        </form>

        {/* Cadastrar-se section */}
        <div className="mt-6 pt-5 border-t border-[#1e3f53]/10 text-center">
          <p className="text-xs text-[#1e3f53]/70 mb-2">Ainda não tem uma conta?</p>
          <button
            type="button"
            onClick={() => {
              setRegError('');
              setRegSuccessMsg('');
              setShowRegisterModal(true);
            }}
            className="w-full py-2.5 px-4 bg-[#f1f1f1] hover:bg-[#1e3f53]/10 text-[#1e3f53] font-medium text-xs rounded-xl border border-[#1e3f53]/20 transition-colors cursor-pointer"
          >
            Cadastrar-se
          </button>
        </div>
      </div>

      {/* Footer Info */}
      <footer className="mt-8 text-center text-xs text-[#1e3f53]/60">
        © {new Date().getFullYear()} GC Estratégias Literárias · Plano Diretor · Todos os direitos reservados
      </footer>

      {/* ======================================================== */}
      {/* REGISTRATION MODAL */}
      {/* ======================================================== */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-lg w-full p-6 sm:p-7 relative my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10 mb-4">
              <div>
                <h3 className="text-base font-bold text-[#1e3f53]">Cadastro de Mentorado(a)</h3>
                <p className="text-xs text-[#1e3f53]/70">Programa de Mentoria Plano Diretor</p>
              </div>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {regSuccessMsg ? (
              <div className="py-6 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mb-2">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-base font-semibold text-[#1e3f53]">Solicitação Enviada!</h4>
                <p className="text-xs text-[#1e3f53]/80 leading-relaxed bg-[#f1f1f1] p-4 rounded-xl border border-[#1e3f53]/15">
                  “Cadastro realizado! Sua conta está aguardando a aprovação da equipe do Plano Diretor. Assim que seu acesso for liberado, você poderá entrar no portal.”
                </p>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="w-full py-2.5 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] transition-colors cursor-pointer"
                >
                  Concluir e voltar ao Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                {regError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                {/* Nome completo */}
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    Nome Completo <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Seu nome completo (será seu login)"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                  <span className="text-[10px] text-[#1e3f53]/60 mt-0.5 block">
                    Use seu nome completo. Ele será o identificador de login no portal.
                  </span>
                </div>

                {/* Especialidade */}
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    Atuação Principal
                  </label>
                  <select
                    value={regSpecialty}
                    onChange={(e) => setRegSpecialty(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  >
                    <option value="Escritor(a)">Escritor(a)</option>
                    <option value="Ilustrador(a)">Ilustrador(a)</option>
                    <option value="Escritor(a) e Ilustrador(a)">Escritor(a) e Ilustrador(a)</option>
                  </select>
                </div>

                {/* Senha e Confirmar Senha */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                      Crie sua Senha <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={regShowPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Mínimo 6 caracteres"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-9 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                      />
                      <button
                        type="button"
                        onClick={() => setRegShowPassword(!regShowPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#1e3f53]/50 hover:text-[#1e3f53]"
                      >
                        {regShowPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                      Confirmar Senha <span className="text-red-500">*</span>
                    </label>
                    <input
                      type={regShowPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder="Repita sua senha"
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                    />
                  </div>
                </div>

                {/* E-mail de Recuperação */}
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    E-mail de Recuperação de Senha <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="seuemail@exemplo.com"
                    value={regRecoveryEmail}
                    onChange={(e) => setRegRecoveryEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                  <span className="text-[10px] text-[#1e3f53]/60 mt-0.5 block">
                    Obrigatório para segurança da sua conta e redefinição de acesso caso esqueça sua senha.
                  </span>
                </div>

                {/* Código de convite */}
                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    Código de Convite ou Turma (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: PLANO-2026"
                    value={regInviteCode}
                    onChange={(e) => setRegInviteCode(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] placeholder-[#1e3f53]/40 focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                {/* Aviso sobre segurança da senha */}
                <div className="p-3 bg-[#f1f1f1] rounded-xl text-[11px] text-[#1e3f53]/80 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-[#1e3f53] mt-0.5" />
                  <span>
                    A senha cadastrada é pessoal e intransferível. Por segurança, os novos cadastros passam por aprovação prévia da equipe do Plano Diretor antes da liberação do acesso.
                  </span>
                </div>

                {/* LGPD and Terms checkbox */}
                <div className="flex items-start gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="acceptTerms"
                    checked={regAcceptedTerms}
                    onChange={(e) => setRegAcceptedTerms(e.target.checked)}
                    className="mt-0.5 rounded text-[#1e3f53] focus:ring-[#1e3f53]"
                    required
                  />
                  <label htmlFor="acceptTerms" className="text-xs text-[#1e3f53]/80 leading-snug">
                    Concordo com os Termos de Uso e a Política de Privacidade do portal Plano Diretor, autorizando o tratamento de meus dados exclusivamente para a execução da mentoria.
                  </label>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2 text-xs font-medium text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={regSubmitting}
                    className="px-5 py-2.5 bg-[#1e3f53] hover:bg-[#163040] text-white text-xs font-medium rounded-xl shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {regSubmitting ? 'Cadastrando...' : 'Solicitar Cadastro'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FORGOT PASSWORD MODAL */}
      {/* ======================================================== */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-[#1e3f53]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#1e3f53]/20 shadow-xl max-w-md w-full p-6 relative">
            <div className="flex items-center justify-between pb-3 border-b border-[#1e3f53]/10 mb-4">
              <h3 className="text-sm font-bold text-[#1e3f53]">Recuperação de Senha</h3>
              <button
                onClick={() => {
                  setShowForgotModal(false);
                  setForgotStep('request');
                  setForgotMsg('');
                  setForgotError('');
                }}
                className="text-[#1e3f53]/50 hover:text-[#1e3f53] text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {forgotMsg && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 leading-relaxed">
                {forgotMsg}
              </div>
            )}

            {forgotError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                {forgotError}
              </div>
            )}

            {forgotStep === 'request' ? (
              <form onSubmit={handleForgotRequest} className="space-y-3.5">
                <p className="text-xs text-[#1e3f53]/80 leading-relaxed">
                  Informe o seu <strong>nome completo</strong> e, caso tenha informado no cadastro, o seu <strong>e-mail de recuperação</strong>.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Seu nome completo"
                    value={forgotFullName}
                    onChange={(e) => setForgotFullName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    E-mail de Recuperação Cadastrado <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="seuemail@exemplo.com"
                    value={forgotRecoveryEmail}
                    onChange={(e) => setForgotRecoveryEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-3.5 py-2 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl cursor-pointer"
                  >
                    Fechar
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSubmitting}
                    className="px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] cursor-pointer disabled:opacity-50"
                  >
                    {forgotSubmitting ? 'Verificando...' : 'Solicitar Redefinição'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePasswordReset} className="space-y-3.5">
                <p className="text-xs text-[#1e3f53]/80">
                  Código de recuperação verificado. Digite sua nova senha abaixo:
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    Nova Senha
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Mínimo de 6 caracteres"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1e3f53] uppercase tracking-wide mb-1">
                    Confirmar Nova Senha
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Repita a nova senha"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-[#f1f1f1]/50 border border-[#1e3f53]/20 rounded-xl text-xs text-[#1e3f53] focus:outline-none focus:ring-2 focus:ring-[#1e3f53]"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep('request')}
                    className="px-3.5 py-2 text-xs text-[#1e3f53] hover:bg-[#1e3f53]/10 rounded-xl cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={forgotSubmitting}
                    className="px-4 py-2 bg-[#1e3f53] text-white text-xs font-medium rounded-xl hover:bg-[#163040] cursor-pointer disabled:opacity-50"
                  >
                    {forgotSubmitting ? 'Atualizando...' : 'Definir Nova Senha'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
