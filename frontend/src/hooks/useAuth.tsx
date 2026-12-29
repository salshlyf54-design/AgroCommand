import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { AuthUser } from '../types/domain';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  isOwner: boolean;
  isSupervisor: boolean;
  isReviewer: boolean;
  roleLabel: string;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.get<AuthUser>('/auth/me');
      setUser(me);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ accessToken: string; user: AuthUser }>('/auth/login', {
      email,
      password,
    });
    setStoredToken(res.accessToken);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const value = useMemo<AuthContextValue>(() => {
    const isAdmin = user?.systemRole === 'ADMIN';
    const isOwner = Boolean(user?.memberships.some((m) => m.role === 'OWNER'));
    const isSupervisor = Boolean(user?.memberships.some((m) => m.role === 'SUPERVISOR'));
    const isReviewer = Boolean(user?.memberships.some((m) => m.role === 'REVIEWER'));

    let roleLabel = 'مستخدم';
    if (isAdmin) roleLabel = 'مدير النظام';
    else if (isReviewer) roleLabel = 'المراجع الزراعي المخوّل';
    else if (isOwner && isSupervisor) roleLabel = 'مالك ومشرف مزرعة';
    else if (isOwner) roleLabel = 'مالك المزرعة';
    else if (isSupervisor) roleLabel = 'المشرف الزراعي';

    return {
      user,
      loading,
      isAdmin,
      isOwner,
      isSupervisor,
      isReviewer,
      roleLabel,
      login,
      logout,
      refreshUser,
    };
  }, [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
