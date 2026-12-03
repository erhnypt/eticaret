'use client';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth-store';
import { useCart } from '@/lib/hooks';

export function Header() {
  const { user, logout } = useAuth();
  const { data: cart } = useCart();
  const qc = useQueryClient();
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-xl font-extrabold">E-Ticaret</Link>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/category/giyim" className="hover:underline">Giyim</Link>
          <Link href="/category/ayakkabi" className="hover:underline">Ayakkabı</Link>
          <Link href="/category/elektronik" className="hover:underline">Elektronik</Link>
          <Link href="/cart" className="relative font-semibold">Sepet{cart && cart.itemCount > 0 && <span className="ml-1 rounded-full bg-orange-500 px-1.5 text-xs text-white">{cart.itemCount}</span>}</Link>
          {user ? (
            <>
              <Link href="/orders" className="hover:underline">Siparişlerim</Link>
              <button onClick={() => { logout(); qc.clear(); }} className="text-gray-500 hover:underline">Çıkış</button>
            </>
          ) : <Link href="/login" className="hover:underline">Giriş</Link>}
        </nav>
      </div>
    </header>
  );
}
