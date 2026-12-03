'use client';
import { create } from 'zustand';
import type { AuthUser } from '@eticaret/shared-types';
import { createClientApi } from '@eticaret/ui/client-api';

export const useAuth = create<{ user: AuthUser | null; hydrated: boolean; set: (u: AuthUser | null) => void }>((set) => ({ user: null, hydrated: false, set: (user) => set({ user, hydrated: true }) }));

export const { api, session } = createClientApi({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1',
  prefix: 'admin',
  onSessionExpired: () => useAuth.getState().set(null),
});
