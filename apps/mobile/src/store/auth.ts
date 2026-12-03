import { create } from 'zustand';
import type { AuthResult, AuthUser } from '@eticaret/shared-types';
import { setSessionExpiredHandler, tokens } from '@/lib/api';
import { storage } from '@/lib/storage';

interface AuthState {
  user: AuthUser | null;
  setSession: (r: AuthResult) => void;
  logout: () => void;
}

const stored = storage.getString('user');

export const useAuth = create<AuthState>((set) => ({
  user: tokens.access && stored ? (JSON.parse(stored) as AuthUser) : null,
  setSession: (r) => {
    tokens.set(r.accessToken, r.refreshToken);
    storage.set('user', JSON.stringify(r.user));
    set({ user: r.user });
  },
  logout: () => {
    tokens.clear();
    storage.remove('user');
    set({ user: null });
  },
}));

setSessionExpiredHandler(() => useAuth.getState().logout());
