'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Select } from '@eticaret/ui';
import type { OrderDto } from '@eticaret/shared-types';
import { api } from '@/lib/client';
import { formatPrice, NEXT_STATUS, STATUS_LABELS } from '@/lib/format';
import { useToast } from '@/lib/toast';

function OrderRow({ o }: { o: OrderDto }) {
  const qc = useQueryClient();
  const next = NEXT_STATUS[o.status] ?? [];
  const [status, setStatus] = useState('');
  const [tracking, setTracking] = useState(o.trackingNumber ?? '');
  const update = useMutation({
    mutationFn: () => api.patch(`/admin/orders/${o.id}/status`, { status, trackingNumber: tracking || undefined }),
    onSuccess: () => { setStatus(''); useToast.getState().show('Durum güncellendi', 'success'); void qc.invalidateQueries({ queryKey: ['admin-orders'] }); },
  });
  return (
    <tr className="border-b align-top last:border-0">
      <td className="p-3"><b>{o.orderNumber}</b><br /><span className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleString('tr-TR')}</span></td>
      <td className="text-sm">{o.shippingAddress.fullName}<br /><span className="text-gray-500">{o.shippingAddress.district}/{o.shippingAddress.city}</span></td>
      <td className="text-sm">{o.items.map((i) => <div key={i.id}>{i.quantity}× {i.productTitle} <span className="text-gray-500">({i.variantName})</span></div>)}</td>
      <td className="font-semibold">{formatPrice(o.totalAmount)}</td>
      <td><Badge tone={o.status === 'CANCELLED' || o.status === 'REFUNDED' ? 'red' : o.status === 'DELIVERED' ? 'green' : 'blue'}>{STATUS_LABELS[o.status]}</Badge>{o.trackingNumber && <div className="mt-1 text-xs text-gray-500">{o.trackingNumber}</div>}</td>
      <td className="pr-3">
        {next.length > 0 && (
          <div className="flex min-w-48 flex-col gap-1">
            <select aria-label="Yeni durum" className="h-9 rounded border bg-white px-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Durum değiştir…</option>{next.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}</select>
            {status === 'SHIPPED' && <input aria-label="Takip numarası" placeholder="Kargo takip no" className="h-9 rounded border px-2 text-sm" value={tracking} onChange={(e) => setTracking(e.target.value)} />}
            <Button className="h-9" disabled={!status || update.isPending || (status === 'SHIPPED' && !tracking)} onClick={() => update.mutate()}>Uygula</Button>
          </div>
        )}
      </td>
    </tr>
  );
}

export default function Orders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data } = useQuery({ queryKey: ['admin-orders', status, page], queryFn: () => api.page<OrderDto>('/admin/orders', { status, page, limit: 20 }) });
  return (
    <>
      <div className="mb-4 flex items-end justify-between"><h1 className="text-2xl font-extrabold">Siparişler</h1>
        <div className="w-56"><Select label="Duruma göre" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Tümü</option>{Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></div></div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm"><thead className="border-b bg-gray-50 text-gray-500"><tr><th className="p-3">Sipariş</th><th>Müşteri</th><th>Ürünler</th><th>Tutar</th><th>Durum</th><th /></tr></thead>
          <tbody>{data?.items.map((o) => <OrderRow key={o.id + o.status} o={o} />)}</tbody></table>
        {data?.items.length === 0 && <p className="p-6 text-center text-gray-500">Sipariş yok.</p>}
      </Card>
      {data && data.meta.totalPages > 1 && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</Button>{page} / {data.meta.totalPages}<Button variant="outline" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>›</Button></div>}
    </>
  );
}
