import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/Header';
import { Providers, Toast } from '@/components/Providers';
import { SITE_URL } from '@/lib/format';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'E-Ticaret — Giyim, Ayakkabı, Elektronik', template: '%s | E-Ticaret' },
  description: 'Giyim, ayakkabı ve elektronikte uygun fiyatlar, hızlı kargo ve güvenli ödeme.',
  openGraph: { type: 'website', siteName: 'E-Ticaret', locale: 'tr_TR' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <Providers>
          <Header />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
          <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500">© {new Date().getFullYear()} E-Ticaret · <a href="/privacy" className="underline">Gizlilik Politikası</a></footer>
          <Toast />
        </Providers>
      </body>
    </html>
  );
}
