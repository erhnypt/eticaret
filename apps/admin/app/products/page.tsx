'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Field } from '@eticaret/ui';
import type { ProductListItem } from '@eticaret/shared-types';
import { api } from '@/lib/client';
import { formatPrice } from '@/lib/format';

export default function Products() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data } = useQuery({ queryKey: ['admin-products', q, page], queryFn: () => api.page<ProductListItem & { totalStock: number }>('/admin/products', { q, page, limit: 20 }) });
  return (
    <>
      <div className="mb-4 flex items-end justify-between gap-4">
        <h1 className="text-2xl font-extrabold">Ürünler</h1>
        <div className="flex items-end gap-3"><div className="w-64"><Field label="Ara" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div><Link href="/products/new"><Button className="mb-3">+ Yeni Ürün</Button></Link></div>
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-gray-50 text-gray-500"><tr><th className="p-3">Ürün</th><th>Fiyat</th><th>Toplam Stok</th><th>Durum</th><th /></tr></thead>
          <tbody>{data?.items.map((p) => (
            <tr key={p.id} className="border-b last:border-0">
              <td className="p-3 font-medium">{p.title}</td><td>{formatPrice(p.basePrice)}</td>
              <td><Badge tone={p.totalStock === 0 ? 'red' : p.totalStock < 10 ? 'amber' : 'green'}>{p.totalStock}</Badge></td>
              <td>{p.isActive ? <Badge tone="green">Aktif</Badge> : <Badge>Pasif</Badge>}</td>
              <td className="pr-3 text-right"><Link className="underline" href={`/products/${p.id}`}>Düzenle</Link></td>
            </tr>))}</tbody>
        </table>
      </Card>
      {data && data.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</Button>{page} / {data.meta.totalPages}<Button variant="outline" disabled={page >= data.meta.totalPages} onClick={() => setPage(page + 1)}>›</Button>
        </div>
      )}
    </>
  );
}
