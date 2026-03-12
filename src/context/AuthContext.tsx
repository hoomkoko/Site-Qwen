'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { State } from '@/lib/state';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface AuthContextType {
  user: any | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string; user?: any }>;
  register: (email: string, password: string, name: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  updateUser: (updatedUser: any) => boolean;
  changePassword: (oldPassword: string, newPassword: string) => Promise<{ success: boolean; message?: string }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    setUser(State.getCurrentUser());
    const handler = (e: Event) => setUser((e as CustomEvent).detail);
    window.addEventListener('authChange', handler);
    return () => window.removeEventListener('authChange', handler);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await State.login(email, password);
    if (result.success) setUser(result.user);
    return result;
  }, []);

  const register = useCallback(async (email: string, password: string, name: string) => {
    return await State.register(email, password, name);
  }, []);

  const logout = useCallback(() => {
    State.logout();
    setUser(null);
  }, []);

  const updateUser = useCallback((updatedUser: any) => {
    const result = State.updateUserData(updatedUser);
    if (result) setUser({ ...updatedUser });
    return result;
  }, []);

  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => {
    return await State.changePassword(oldPassword, newPassword);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAdmin: user?.role === 'Admin', login, register, logout, updateUser, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
