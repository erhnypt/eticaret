'use client';
import Link from 'next/link';
import { Badge, Card } from '@eticaret/ui';
import { useOrders } from '@/lib/hooks';
import { formatPrice, STATUS_LABELS } from '@/lib/format';

export default function OrdersPage() {
  const { data, isLoading } = useOrders();
  if (isLoading) return <p>Yükleniyor…</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-extrabold">Siparişlerim</h1>
      {data?.items.length === 0 && <p className="text-gray-500">Henüz siparişiniz yok.</p>}
      <div className="space-y-3">
        {data?.items.map((o) => (
          <Link key={o.id} href={`/orders/${o.id}`} className="block"><Card className="flex items-center justify-between hover:shadow-md">
            <div><b>{o.orderNumber}</b><p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleDateString('tr-TR')} · {o.items.length} kalem</p></div>
            <div className="text-right"><Badge tone={o.status === 'CANCELLED' ? 'red' : o.status === 'DELIVERED' ? 'green' : 'blue'}>{STATUS_LABELS[o.status]}</Badge><p className="mt-1 font-bold">{formatPrice(o.totalAmount)}</p></div>
          </Card></Link>
        ))}
      </div>
    </>
  );
}
