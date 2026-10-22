import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { UserPublicProfile } from '../types/index.ts';
import { api } from '../lib/api.ts';

interface AuthContextType {
  user: UserPublicProfile | null;
  token: string | null;
  loading: boolean;
  login: (fullName: string, pass: string) => Promise<UserPublicProfile>;
  register: (payload: {
    fullName: string;
    password: string;
    confirmPassword: string;
    recoveryEmail: string;
    inviteCode?: string;
    specialty?: string;
  }) => Promise<{ message: string; user: UserPublicProfile }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublicProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('gc_pd_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      const stored = localStorage.getItem('gc_pd_token');
      if (!stored) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.getMe();
        setUser(res.user);
      } catch (err) {
        console.warn('Sessão expirada ou inválida:', err);
        localStorage.removeItem('gc_pd_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, []);

  const login = async (fullName: string, pass: string) => {
    const res = await api.login(fullName, pass);
    localStorage.setItem('gc_pd_token', res.token);
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    fullName: string;
    password: string;
    confirmPassword: string;
    recoveryEmail: string;
    inviteCode?: string;
    specialty?: string;
  }) => {
    return api.register(payload);
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('gc_pd_token');
      setToken(null);
      setUser(null);
    }
  };

  const refreshUser = async () => {
    try {
      const res = await api.getMe();
      setUser(res.user);
    } catch {
      logout();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
}
