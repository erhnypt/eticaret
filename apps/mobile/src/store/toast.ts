import { create } from 'zustand';

interface ToastState {
  message: string | null;
  kind: 'error' | 'success';
  show: (message: string, kind?: 'error' | 'success') => void;
  hide: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;
export const useToast = create<ToastState>((set) => ({
  message: null,
  kind: 'error',
  show: (message, kind = 'error') => {
    clearTimeout(timer);
    set({ message, kind });
    timer = setTimeout(() => set({ message: null }), 3500);
  },
  hide: () => set({ message: null }),
}));
