'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiClientError } from '@eticaret/ui/client-api';
import { session, useAuth } from '@/lib/client';
import { useToast } from '@/lib/toast';

const onError = (e: unknown): void => useToast.getState().show(e instanceof ApiClientError ? e.message : 'Bir hata oluştu.');

export function Shell({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ queryCache: new QueryCache({ onError }), mutationCache: new MutationCache({ onError }), defaultOptions: { queries: { retry: 1 } } }));
  const { user, hydrated, set } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const { msg, kind } = useToast();
  useEffect(() => set(session.user()), [set]);
  const isAdmin = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');
  useEffect(() => { if (hydrated && !isAdmin && path !== '/login') router.replace('/login'); }, [hydrated, isAdmin, path, router]);

  const nav = [['/products', 'Ürünler'], ['/orders', 'Siparişler']];
  return (
    <QueryClientProvider client={client}>
      {isAdmin && (
        <header className="border-b border-gray-200 bg-white">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <b>Yönetim Paneli</b>
            <nav className="flex items-center gap-5 text-sm">
              {nav.map(([href, label]) => <Link key={href} href={href} className={path.startsWith(href) ? 'font-bold underline' : ''}>{label}</Link>)}
              <button className="text-gray-500" onClick={() => { session.clear(); set(null); client.clear(); router.replace('/login'); }}>Çıkış</button>
            </nav>
          </div>
        </header>
      )}
      <main className="mx-auto max-w-6xl px-4 py-6">{(isAdmin || path === '/login') && children}</main>
      {msg && <div role="status" className={`fixed right-4 top-4 z-50 rounded-lg px-4 py-3 text-white shadow-lg ${kind === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>{msg}</div>}
    </QueryClientProvider>
  );
}
