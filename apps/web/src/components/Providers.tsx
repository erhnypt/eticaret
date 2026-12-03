'use client';
import { useEffect, useState } from 'react';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClientError } from '@eticaret/ui/client-api';
import { session } from '@/lib/client';
import { useAuth } from '@/lib/auth-store';
import { useToast } from '@/lib/toast';

const onError = (e: unknown): void => useToast.getState().show(e instanceof ApiClientError ? e.message : 'Bir hata oluştu.');

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ queryCache: new QueryCache({ onError }), mutationCache: new MutationCache({ onError }), defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }));
  const setUser = useAuth((s) => s.set);
  useEffect(() => setUser(session.user()), [setUser]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function Toast() {
  const { msg, kind } = useToast();
  if (!msg) return null;
  return <div role="status" className={`fixed right-4 top-4 z-50 rounded-lg px-4 py-3 text-white shadow-lg ${kind === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>{msg}</div>;
}
