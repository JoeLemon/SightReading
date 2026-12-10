import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import {
  LOCAL_PROFILE,
  LOCAL_USER,
  type LocalUser,
  type Profile,
} from './localIdentity';

/**
 * 本地版身份层。
 *
 * 桌面/本地版本没有账号系统：每个浏览器就是一个独立的“学员”，
 * 同时拥有管理员权限，因此教师端（/cms）与学生端（/client）都直接可用，
 * 不再需要登录、注册、白名单校验或角色审批。
 */

export type { AppRole, LocalUser, Profile } from './localIdentity';

export interface AuthContextValue {
  user: LocalUser | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: { email: string; password: string; nickname: string }) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  resetPassword: (email: string, redirectTo?: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const refreshProfile = useCallback(async () => {
    // 本地身份是常量，无需刷新。
  }, []);

  const signIn = useCallback(async () => {
    // 本地版没有登录流程。
  }, []);

  const signUp = useCallback(async () => {
    // 本地版没有注册流程。
    return { needsConfirmation: false };
  }, []);

  const signOut = useCallback(async () => {
    // 本地版没有登出流程。
  }, []);

  const resetPassword = useCallback(async () => {
    // 本地版没有密码。
  }, []);

  const updatePassword = useCallback(async () => {
    // 本地版没有密码。
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user: LOCAL_USER,
    profile: LOCAL_PROFILE,
    loading: false,
    profileLoading: false,
    configured: true,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    resetPassword,
    updatePassword,
  }), [refreshProfile, resetPassword, signIn, signOut, signUp, updatePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
