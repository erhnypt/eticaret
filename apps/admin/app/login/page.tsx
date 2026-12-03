'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Field } from '@eticaret/ui';
import type { AuthResult } from '@eticaret/shared-types';
import { api, session, useAuth } from '@/lib/client';
import { useToast } from '@/lib/toast';

export default function Login() {
  const router = useRouter();
  const set = useAuth((s) => s.set);
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post<AuthResult>('/auth/login', f);
      if (r.user.role === 'CUSTOMER') throw new Error('Bu panele erişim yetkiniz yok.');
      session.save(r);
      set(r.user);
      router.replace('/products');
    } catch (err) { useToast.getState().show(err instanceof Error ? err.message : 'Hata'); } finally { setBusy(false); }
  }
  return (
    <Card className="mx-auto mt-16 max-w-sm">
      <h1 className="mb-4 text-xl font-extrabold">Yönetici Girişi</h1>
      <form onSubmit={submit}>
        <Field label="E-posta" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        <Field label="Şifre" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
        <Button className="w-full" disabled={busy}>Giriş Yap</Button>
      </form>
    </Card>
  );
}
