'use client';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, Field } from '@eticaret/ui';
import type { AuthResult } from '@eticaret/shared-types';
import { api, session } from '@/lib/client';
import { useAuth } from '@/lib/auth-store';

function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get('next');
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.set);
  const [register, setRegister] = useState(false);
  const [f, setF] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post<AuthResult>(register ? '/auth/register' : '/auth/login', register ? f : { email: f.email, password: f.password });
      session.save(r);
      setUser(r.user);
      await qc.invalidateQueries(); // misafir sepeti birleşti
      router.replace(next && next.startsWith('/') ? next : '/');
    } catch (err) {
      const { useToast } = await import('@/lib/toast');
      useToast.getState().show(err instanceof Error ? err.message : 'Hata');
    } finally { setBusy(false); }
  }
  return (
    <Card className="mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-extrabold">{register ? 'Kayıt Ol' : 'Giriş Yap'}</h1>
      <form onSubmit={submit}>
        {register && <><Field label="Ad" value={f.firstName} onChange={set('firstName')} required /><Field label="Soyad" value={f.lastName} onChange={set('lastName')} required /></>}
        <Field label="E-posta" type="email" autoComplete="email" value={f.email} onChange={set('email')} required />
        <Field label="Şifre (en az 8 karakter)" type="password" minLength={8} autoComplete={register ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} required />
        <Button className="w-full" disabled={busy}>{register ? 'Kayıt Ol' : 'Giriş Yap'}</Button>
      </form>
      <button className="mt-4 w-full text-center text-sm underline" onClick={() => setRegister((r) => !r)}>{register ? 'Hesabım var, giriş yap' : 'Hesabın yok mu? Kayıt ol'}</button>
    </Card>
  );
}
export default function LoginPage() { return <Suspense><LoginForm /></Suspense>; }
