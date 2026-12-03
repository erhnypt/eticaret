'use client';
import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, Card, Field } from '@eticaret/ui';
import type { ProductDetail, ProductVariantDto } from '@eticaret/shared-types';
import { api } from '@/lib/client';
import { useToast } from '@/lib/toast';

function VariantRow({ productId, v }: { productId: string; v: ProductVariantDto }) {
  const qc = useQueryClient();
  const [stock, setStock] = useState(String(v.stock));
  const [price, setPrice] = useState(String(v.price));
  const save = useMutation({
    mutationFn: () => api.patch(`/products/${productId}/variants/${v.id}`, { stock: Number(stock), price: Number(price) }),
    onSuccess: () => { useToast.getState().show('Kaydedildi', 'success'); void qc.invalidateQueries({ queryKey: ['admin-product', productId] }); },
  });
  const dirty = stock !== String(v.stock) || price !== String(v.price);
  return (
    <tr className="border-b last:border-0">
      <td className="p-3"><b>{v.name}</b><br /><span className="text-xs text-gray-500">{v.sku}</span></td>
      <td><input aria-label="Fiyat" className="h-9 w-28 rounded border px-2" type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} /></td>
      <td><input aria-label="Stok" className="h-9 w-24 rounded border px-2" type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} /></td>
      <td className="pr-3 text-right"><Button className="h-9" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>Kaydet</Button></td>
    </tr>
  );
}

export default function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { data: p } = useQuery({ queryKey: ['admin-product', id], queryFn: () => api.get<ProductDetail>(`/admin/products/${id}`) });
  const [nv, setNv] = useState({ sku: '', name: '', color: '', size: '', price: '', stock: '0' });
  const refresh = (): Promise<void> => qc.invalidateQueries({ queryKey: ['admin-product', id] });
  const toggle = useMutation({ mutationFn: (isActive: boolean) => api.patch(`/products/${id}`, { isActive }), onSuccess: refresh });
  const addVariant = useMutation({
    mutationFn: () => api.post(`/products/${id}/variants`, { sku: nv.sku, name: nv.name, attributes: Object.fromEntries([['color', nv.color], ['size', nv.size]].filter(([, v]) => v)), price: Number(nv.price), stock: Number(nv.stock) }),
    onSuccess: () => { setNv({ sku: '', name: '', color: '', size: '', price: '', stock: '0' }); void refresh(); },
  });
  if (!p) return <p>Yükleniyor…</p>;
  const n = (k: keyof typeof nv) => (e: React.ChangeEvent<HTMLInputElement>) => setNv((s) => ({ ...s, [k]: e.target.value }));
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <div><h1 className="text-2xl font-extrabold">{p.title}</h1><p className="text-sm text-gray-500">{p.category.name} · /{p.slug}</p></div>
        <div className="flex items-center gap-3">{p.isActive ? <Badge tone="green">Aktif</Badge> : <Badge>Pasif</Badge>}<Button variant={p.isActive ? 'danger' : 'primary'} disabled={toggle.isPending} onClick={() => toggle.mutate(!p.isActive)}>{p.isActive ? 'Pasife Al' : 'Aktifleştir'}</Button></div>
      </div>
      <Card className="mb-6 overflow-x-auto p-0">
        <table className="w-full text-left text-sm"><thead className="border-b bg-gray-50 text-gray-500"><tr><th className="p-3">Varyant</th><th>Fiyat (₺)</th><th>Stok</th><th /></tr></thead>
          <tbody>{p.variants.map((v) => <VariantRow key={v.id + v.stock + v.price} productId={p.id} v={v} />)}</tbody></table>
      </Card>
      <Card>
        <h2 className="mb-3 font-bold">Varyant Ekle</h2>
        <form className="grid gap-x-3 md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); addVariant.mutate(); }}>
          <Field label="SKU" value={nv.sku} onChange={n('sku')} required /><Field label="Ad (örn. Kırmızı / XL)" value={nv.name} onChange={n('name')} required />
          <Field label="Renk" value={nv.color} onChange={n('color')} /><Field label="Beden" value={nv.size} onChange={n('size')} />
          <Field label="Fiyat" type="number" step="0.01" min="0" value={nv.price} onChange={n('price')} required /><Field label="Stok" type="number" min="0" value={nv.stock} onChange={n('stock')} required />
          <div><Button disabled={addVariant.isPending}>Ekle</Button></div>
        </form>
      </Card>
    </>
  );
}
