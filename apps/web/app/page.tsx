import Link from 'next/link';
import type { CategoryNode, ProductListItem } from '@eticaret/shared-types';
import { ProductCard } from '@/components/ProductCard';
import { fetchApi } from '@/lib/server-api';

export const revalidate = 60; // ISR

export default async function Home() {
  const [products, cats] = await Promise.all([fetchApi<ProductListItem[]>('/products?limit=8&sort=newest'), fetchApi<CategoryNode[]>('/categories')]);
  return (
    <>
      <section className="mb-10 rounded-3xl bg-gray-900 p-10 text-white">
        <h1 className="text-4xl font-extrabold">Yeni sezon, yeni fırsatlar</h1>
        <p className="mt-2 text-gray-300">500 ₺ üzeri siparişlerde ücretsiz kargo.</p>
      </section>
      <div className="mb-8 flex flex-wrap gap-2">
        {cats?.data.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-sm hover:bg-gray-100">{c.name}</Link>)}
      </div>
      <h2 className="mb-4 text-2xl font-bold">Yeni Gelenler</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{products?.data.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {!products?.data.length && <p className="text-gray-500">Ürünler şu anda yüklenemiyor.</p>}
    </>
  );
}
