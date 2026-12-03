'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card } from '@eticaret/ui';
import { useCart, useRemoveItem, useSetQuantity } from '@/lib/hooks';
import { useAuth } from '@/lib/auth-store';
import { formatPrice } from '@/lib/format';

export default function CartPage() {
  const { data: cart, isLoading } = useCart();
  const setQty = useSetQuantity();
  const remove = useRemoveItem();
  const user = useAuth((s) => s.user);
  const router = useRouter();
  if (isLoading) return <p>Yükleniyor…</p>;
  if (!cart || cart.items.length === 0) return <div className="py-16 text-center"><p className="mb-4 text-gray-500">Sepetiniz boş.</p><Link href="/" className="font-semibold underline">Alışverişe başla</Link></div>;
  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="space-y-3 md:col-span-2">
        <h1 className="text-2xl font-extrabold">Sepetim</h1>
        {cart.items.map((i) => (
          <Card key={i.variantId} className="flex gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.imageUrl && <img src={i.imageUrl} alt={i.productTitle} width={96} height={96} className="h-24 w-24 rounded-xl bg-gray-100 object-cover" />}
            <div className="flex-1">
              <Link href={`/product/${i.productSlug}`} className="font-semibold hover:underline">{i.productTitle}</Link>
              <p className="text-sm text-gray-500">{i.variantName}</p>
              {i.issue && <p className="text-sm text-red-600">{i.issue === 'OUT_OF_STOCK' ? 'Stokta yok' : `Stokta yalnızca ${i.stock} adet var`}</p>}
              <div className="mt-2 flex items-center gap-3">
                <Button variant="outline" className="h-8 w-8 px-0" aria-label="Azalt" onClick={() => (i.quantity > 1 ? setQty.mutate({ variantId: i.variantId, quantity: i.quantity - 1 }) : remove.mutate(i.variantId))}>−</Button>
                <span className="w-6 text-center">{i.quantity}</span>
                <Button variant="outline" className="h-8 w-8 px-0" aria-label="Artır" onClick={() => setQty.mutate({ variantId: i.variantId, quantity: i.quantity + 1 })}>+</Button>
                <button className="ml-4 text-sm text-gray-500 underline" onClick={() => remove.mutate(i.variantId)}>Kaldır</button>
              </div>
            </div>
            <p className="font-bold">{formatPrice(i.lineTotal)}</p>
          </Card>
        ))}
      </div>
      <Card className="h-fit">
        <div className="mb-4 flex justify-between"><span>Ara Toplam</span><b>{formatPrice(cart.subtotal)}</b></div>
        <Button className="w-full" disabled={cart.hasIssues} onClick={() => router.push(user ? '/checkout' : '/login?next=/checkout')}>{user ? 'Ödemeye Geç' : 'Giriş Yap ve Öde'}</Button>
      </Card>
    </div>
  );
}
