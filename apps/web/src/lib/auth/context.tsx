'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from './api';
import { UserRole, LoginDto, RegisterDto } from '@alerte-residence/shared';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: UserRole;
  commune?: string | null;
  residenceName?: string | null;
  organizationId?: string | null;
  organization?: {
    id: string;
    name: string;
    sector: string;
    entitledUntil?: string | null;
  } | null;
  premiumUntil?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (dto: LoginDto) => Promise<void>;
  register: (dto: RegisterDto) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isPremiumOrOrg: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('ar_access_token');
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      const data = await apiRequest<AuthUser>('/auth/me');
      setUser(data);
      localStorage.setItem('ar_user', JSON.stringify(data));
    } catch (e) {
      setUser(null);
      localStorage.removeItem('ar_access_token');
      localStorage.removeItem('ar_refresh_token');
      localStorage.removeItem('ar_user');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Initialiser depuis le localStorage pour éviter tout clignotement
    const cached = localStorage.getItem('ar_user');
    if (cached) {
      try {
        setUser(JSON.parse(cached));
      } catch (e) {}
    }
    refreshUser();
  }, []);

  const login = async (dto: LoginDto) => {
    const res = await apiRequest<{ user: AuthUser; accessToken: string; refreshToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(dto),
    });

    localStorage.setItem('ar_access_token', res.accessToken);
    localStorage.setItem('ar_refresh_token', res.refreshToken);
    localStorage.setItem('ar_user', JSON.stringify(res.user));
    setUser(res.user);
  };

  const register = async (dto: RegisterDto) => {
    const res = await apiRequest<{ user: AuthUser; accessToken: string; refreshToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(dto),
    });

    localStorage.setItem('ar_access_token', res.accessToken);
    localStorage.setItem('ar_refresh_token', res.refreshToken);
    localStorage.setItem('ar_user', JSON.stringify(res.user));
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem('ar_access_token');
    localStorage.removeItem('ar_refresh_token');
    localStorage.removeItem('ar_user');
    setUser(null);
  };

  const now = new Date();
  const isPremium = user?.premiumUntil ? new Date(user.premiumUntil) > now : false;
  const isOrgEntitled = user?.organization?.entitledUntil ? new Date(user.organization.entitledUntil) > now : false;
  const isPrivileged = user?.role === UserRole.ADMIN || user?.role === UserRole.MODERATOR;
  const isPremiumOrOrg = isPremium || isOrgEntitled || isPrivileged;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        isPremiumOrOrg,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
