'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Field, cx } from '@eticaret/ui';
import { useAddresses, useCart, useCheckout, useCreateAddress } from '@/lib/hooks';
import { useAuth } from '@/lib/auth-store';
import { formatPrice } from '@/lib/format';

const empty = { title: 'Ev', fullName: '', phone: '', city: '', district: '', addressLine: '', zipCode: '' };

export default function CheckoutPage() {
  const router = useRouter();
  const { user, hydrated } = useAuth();
  const { data: cart } = useCart();
  const { data: addresses } = useAddresses();
  const createAddress = useCreateAddress();
  const checkout = useCheckout();
  const [selected, setSelected] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(empty);

  useEffect(() => { if (hydrated && !user) router.replace('/login?next=/checkout'); }, [hydrated, user, router]);
  useEffect(() => { if (!selected && addresses?.length) setSelected((addresses.find((a) => a.isDefault) ?? addresses[0]).id); }, [addresses, selected]);
  useEffect(() => { if (addresses && addresses.length === 0) setAdding(true); }, [addresses]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((s) => ({ ...s, [k]: e.target.value }));

  if (!cart) return <p>Yükleniyor…</p>;
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="mb-4 text-2xl font-extrabold">Teslimat Adresi</h1>
        <div className="space-y-3">
          {addresses?.map((a) => (
            <button key={a.id} onClick={() => setSelected(a.id)} className={cx('block w-full rounded-2xl border-2 bg-white p-4 text-left', selected === a.id ? 'border-gray-900' : 'border-gray-200')}>
              <b>{a.title} · {a.fullName}</b><br /><span className="text-gray-600">{a.addressLine}, {a.district}/{a.city} · {a.phone}</span>
            </button>
          ))}
        </div>
        {!adding && <Button variant="outline" className="mt-3" onClick={() => setAdding(true)}>Yeni adres ekle</Button>}
        {adding && (
          <Card className="mt-3">
            <form onSubmit={(e) => { e.preventDefault(); createAddress.mutate({ ...form, zipCode: form.zipCode || undefined }, { onSuccess: (a) => { setSelected(a.id); setAdding(false); setForm(empty); } }); }}>
              <Field label="Başlık" value={form.title} onChange={set('title')} required />
              <Field label="Ad Soyad" value={form.fullName} onChange={set('fullName')} autoComplete="name" required />
              <Field label="Telefon" value={form.phone} onChange={set('phone')} autoComplete="tel" minLength={7} required />
              <div className="grid grid-cols-2 gap-3"><Field label="İl" value={form.city} onChange={set('city')} required /><Field label="İlçe" value={form.district} onChange={set('district')} required /></div>
              <Field label="Açık Adres" value={form.addressLine} onChange={set('addressLine')} minLength={5} required />
              <Field label="Posta Kodu (opsiyonel)" value={form.zipCode} onChange={set('zipCode')} />
              <Button disabled={createAddress.isPending}>Adresi Kaydet</Button>
            </form>
          </Card>
        )}
      </div>
      <Card className="h-fit">
        <div className="mb-2 flex justify-between"><span>Ara Toplam ({cart.itemCount} ürün)</span><b>{formatPrice(cart.subtotal)}</b></div>
        <p className="mb-4 text-sm text-gray-500">Kargo, ödeme sayfasında hesaplanır (500 ₺ üzeri ücretsiz).</p>
        <Button className="w-full" disabled={!selected || cart.hasIssues || checkout.isPending}
          onClick={() => checkout.mutate(selected!, { onSuccess: (r) => { window.location.href = r.payment.redirectUrl; } })}>
          {checkout.isPending ? 'Yönlendiriliyor…' : 'Güvenli Ödemeye Geç'}
        </Button>
      </Card>
    </div>
  );
}
