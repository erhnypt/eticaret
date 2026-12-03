'use client';
import { create } from 'zustand';

export const useToast = create<{ msg: string | null; kind: 'error' | 'success'; show: (m: string, k?: 'error' | 'success') => void }>((set) => {
  let t: ReturnType<typeof setTimeout>;
  return { msg: null, kind: 'error', show: (msg, kind = 'error') => { clearTimeout(t); set({ msg, kind }); t = setTimeout(() => set({ msg: null }), 3500); } };
});
