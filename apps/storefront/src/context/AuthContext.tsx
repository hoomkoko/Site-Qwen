'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import {
  authApi,
  profileApi,
  ApiError,
  getCsrfToken,
  ApiAuthUser,
  AuthMeResponse,
} from '@/lib/api-client';
import { hasAdminAccess } from '@/features/admin/shared/utils/permissions';

export interface AuthUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  phone: string | null;
  address: string | null;
  role: string;
  referralCode: string | null;
  emailVerified: string | null;
  isGuest: boolean;
  country?: string | null;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

type UpdateUserData = Partial<Pick<AuthUser, 'name' | 'email' | 'phone' | 'address' | 'image'>>;

interface AuthContextType {
  user: AuthUser | null;
  isAdmin: boolean;
  loading: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; message?: string; user?: AuthUser }>;
  register: (
    email: string,
    password: string,
    name: string,
    captchaToken?: string
  ) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  updateUser: (data: UpdateUserData) => Promise<boolean>;
  changePassword: (
    oldPassword: string,
    newPassword: string
  ) => Promise<{ success: boolean; message?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function extractAuthUser(payload: AuthMeResponse | { user: ApiAuthUser }): ApiAuthUser {
  if (typeof payload === 'object' && payload !== null && 'user' in payload && payload.user) {
    return payload.user as ApiAuthUser;
  }
  return payload as ApiAuthUser;
}

function normalizeAuthUser(user: ApiAuthUser): AuthUser {
  return {
    ...user,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
    phone: user.phone ?? null,
    address: user.address ?? null,
    referralCode: user.referralCode ?? null,
    emailVerified: user.emailVerified ?? null,
    isGuest: Boolean(user.isGuest),
    role: user.role || 'USER',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(normalizeAuthUser(extractAuthUser(data)));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Bootstrap CSRF cookie if middleware hasn't set it yet (e.g. first paint)
    if (!getCsrfToken()) {
      fetch('/api/auth/csrf', { credentials: 'include' }).catch(() => {});
    }
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const data = await authApi.login(email, password);
      const normalizedUser = normalizeAuthUser(data.user);
      setUser(normalizedUser);
      return { success: true, user: normalizedUser };
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Login failed';
      return { success: false, message };
    }
  }, []);

  const register = useCallback(
    async (email: string, password: string, name: string, captchaToken?: string) => {
      try {
        const data = await authApi.register(email, password, name, captchaToken);
        setUser(normalizeAuthUser(data.user));
        return { success: true };
      } catch (err) {
        const message = err instanceof ApiError ? err.message : 'Registration failed';
        return { success: false, message };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* ignore */
    }
    setUser(null);
  }, []);

  const updateUser = useCallback(async (data: UpdateUserData) => {
    try {
      const payload: {
        name?: string;
        email?: string;
        phone?: string | null;
        address?: string | null;
        image?: string | null;
      } = {};
      if (typeof data.name === 'string') payload.name = data.name;
      if (typeof data.email === 'string') payload.email = data.email;
      if (data.phone !== undefined) payload.phone = data.phone ?? null;
      if (data.address !== undefined) payload.address = data.address ?? null;
      if (data.image !== undefined) payload.image = data.image ?? null;

      const updated = await profileApi.update(payload);
      setUser(normalizeAuthUser(updated));
      return true;
    } catch {
      return false;
    }
  }, []);

  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => {
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ currentPassword: oldPassword, newPassword }),
      });
      const data = await res.json();
      return { success: res.ok, message: data.error || data.message };
    } catch {
      return { success: false, message: 'Failed to change password' };
    }
  }, []);

  const isAdmin = hasAdminAccess(user?.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        loading,
        login,
        register,
        logout,
        updateUser,
        changePassword,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
