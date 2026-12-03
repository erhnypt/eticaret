'use client';
import { create } from 'zustand';
import type { AuthUser } from '@eticaret/shared-types';

interface AuthState {
  user: AuthUser | null;
  hydrated: boolean;
  set: (u: AuthUser | null) => void;
  logout: () => void;
}
export const useAuth = create<AuthState>((set) => ({
  user: null,
  hydrated: false,
  set: (user) => set({ user, hydrated: true }),
  logout: () => {
    for (const k of ['access', 'refresh', 'user']) try { localStorage.removeItem(`web:${k}`); } catch { /* yoksay */ }
    set({ user: null, hydrated: true });
  },
}));
