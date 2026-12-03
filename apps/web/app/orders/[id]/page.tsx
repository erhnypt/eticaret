'use client';
import { use } from 'react';
import { Badge, Card } from '@eticaret/ui';
import { useOrder } from '@/lib/hooks';
import { formatPrice, STATUS_LABELS } from '@/lib/format';

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: o } = useOrder(id);
  if (!o) return <p>Yükleniyor…</p>;
  return (
    <Card className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between"><h1 className="text-xl font-extrabold">{o.orderNumber}</h1><Badge tone="blue">{STATUS_LABELS[o.status]}</Badge></div>
      {o.status === 'PENDING_PAYMENT' && <p className="mt-2 text-sm text-gray-500">Ödemeniz doğrulanıyor…</p>}
      {o.trackingNumber && <p className="mt-2">Kargo takip no: <b>{o.trackingNumber}</b></p>}
      <ul className="mt-4 divide-y divide-gray-100">
        {o.items.map((i) => <li key={i.id} className="flex justify-between py-3"><span>{i.productTitle} <span className="text-gray-500">({i.variantName}) × {i.quantity}</span></span><span>{formatPrice(i.unitPrice * i.quantity)}</span></li>)}
      </ul>
      <p className="mt-2 flex justify-between"><span>Kargo</span><span>{o.shippingCost ? formatPrice(o.shippingCost) : 'Ücretsiz'}</span></p>
      <p className="flex justify-between font-bold"><span>Toplam</span><span>{formatPrice(o.totalAmount)}</span></p>
      <p className="mt-4 text-sm text-gray-600">{o.shippingAddress.fullName} · {o.shippingAddress.addressLine}, {o.shippingAddress.district}/{o.shippingAddress.city}</p>
    </Card>
  );
}
