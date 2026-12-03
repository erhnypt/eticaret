'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, Card, Field, Select } from '@eticaret/ui';
import type { CategoryNode, CreateProductRequest, ProductDetail } from '@eticaret/shared-types';
import { api } from '@/lib/client';
import { useToast } from '@/lib/toast';

const flat = (n: CategoryNode[], d = 0): { id: string; label: string }[] => n.flatMap((c) => [{ id: c.id, label: `${'— '.repeat(d)}${c.name}` }, ...flat(c.children, d + 1)]);
const slugify = (s: string): string => s.toLowerCase().replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function NewProduct() {
  const router = useRouter();
  const { data: cats } = useQuery({ queryKey: ['categories'], queryFn: () => api.get<CategoryNode[]>('/categories') });
  const [f, setF] = useState({ title: '', slug: '', description: '', basePrice: '', categoryId: '', imageUrl: '', sku: '', variantName: 'Standart', stock: '0' });
  const create = useMutation({
    mutationFn: () => {
      const price = Number(f.basePrice);
      const body: CreateProductRequest = {
        title: f.title, slug: f.slug || slugify(f.title), description: f.description, basePrice: price, categoryId: f.categoryId,
        imageUrls: f.imageUrl ? [f.imageUrl] : [], variants: [{ sku: f.sku, name: f.variantName, attributes: {}, price, stock: Number(f.stock) }],
      };
      return api.post<ProductDetail>('/products', body);
    },
    onSuccess: (p) => { useToast.getState().show('Ürün oluşturuldu', 'success'); router.replace(`/products/${p.id}`); },
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Card className="mx-auto max-w-xl">
      <h1 className="mb-4 text-xl font-extrabold">Yeni Ürün</h1>
      <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
        <Field label="Başlık" value={f.title} onChange={set('title')} required />
        <Field label="Slug (boşsa başlıktan üretilir)" value={f.slug} onChange={set('slug')} />
        <Field label="Açıklama" value={f.description} onChange={set('description')} required />
        <Select label="Kategori" value={f.categoryId} onChange={set('categoryId')} required><option value="">Seçin…</option>{cats && flat(cats).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select>
        <Field label="Fiyat (₺)" type="number" step="0.01" min="0" value={f.basePrice} onChange={set('basePrice')} required />
        <Field label="Görsel URL (opsiyonel)" type="url" value={f.imageUrl} onChange={set('imageUrl')} />
        <p className="mb-2 text-sm font-semibold">İlk varyant (diğerlerini kayıttan sonra ekleyebilirsiniz)</p>
        <Field label="SKU" value={f.sku} onChange={set('sku')} required />
        <Field label="Varyant adı" value={f.variantName} onChange={set('variantName')} required />
        <Field label="Stok" type="number" min="0" value={f.stock} onChange={set('stock')} required />
        <Button disabled={create.isPending}>Oluştur</Button>
      </form>
    </Card>
  );
}
