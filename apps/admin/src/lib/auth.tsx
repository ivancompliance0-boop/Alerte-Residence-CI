'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { UserRole } from '@alerte-residence/shared';
import { api, clearSession, TOKEN_KEYS } from './api';

export interface Operator {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

interface AuthContextType {
  operator: Operator | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [operator, setOperator] = useState<Operator | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    clearSession();
    setOperator(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEYS.access)) {
      setIsLoading(false);
      return;
    }
    api<Operator>('/auth/me')
      .then((me) => {
        // Défense en profondeur : une session non interne n'a rien à faire ici.
        if (me.role !== UserRole.ADMIN) {
          clearSession();
          return;
        }
        setOperator(me);
      })
      .catch(() => clearSession())
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ user: Operator; accessToken: string; refreshToken: string }>('/auth/backoffice/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(TOKEN_KEYS.access, res.accessToken);
    localStorage.setItem(TOKEN_KEYS.refresh, res.refreshToken);
    setOperator(res.user);
  };

  return <AuthContext.Provider value={{ operator, isLoading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
