import type { Metadata } from 'next';
import './globals.css';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = { title: 'Yönetim Paneli', robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="tr"><body className="min-h-screen bg-gray-50 text-gray-900 antialiased"><Shell>{children}</Shell></body></html>;
}
