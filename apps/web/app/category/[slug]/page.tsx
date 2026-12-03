import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { CategoryNode, ProductListItem } from '@eticaret/shared-types';
import { ProductCard } from '@/components/ProductCard';
import { fetchApi } from '@/lib/server-api';

export const revalidate = 60;

function find(nodes: CategoryNode[], slug: string): CategoryNode | undefined {
  for (const n of nodes) { if (n.slug === slug) return n; const c = find(n.children, slug); if (c) return c; }
}
const SORTS = [['newest', 'Yeni'], ['price_asc', 'Fiyat ↑'], ['price_desc', 'Fiyat ↓']] as const;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = find((await fetchApi<CategoryNode[]>('/categories'))?.data ?? [], slug);
  return cat ? { title: cat.name, description: `${cat.name} kategorisindeki ürünler`, alternates: { canonical: `/category/${slug}` } } : {};
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string; page?: string }> }) {
  const { slug } = await params;
  const { sort = 'newest', page = '1' } = await searchParams;
  const [cats, res] = await Promise.all([
    fetchApi<CategoryNode[]>('/categories'),
    fetchApi<ProductListItem[]>(`/products?category=${encodeURIComponent(slug)}&sort=${encodeURIComponent(sort)}&page=${encodeURIComponent(page)}&limit=12`),
  ]);
  const cat = find(cats?.data ?? [], slug);
  if (!cat) notFound();
  const meta = res?.meta;
  return (
    <>
      <h1 className="mb-2 text-3xl font-extrabold">{cat.name}</h1>
      <div className="mb-4 flex flex-wrap gap-2">{cat.children.map((c) => <Link key={c.id} href={`/category/${c.slug}`} className="rounded-full border border-gray-300 bg-white px-3 py-1 text-sm">{c.name}</Link>)}</div>
      <div className="mb-6 flex gap-2 text-sm">{SORTS.map(([k, l]) => <Link key={k} href={`/category/${slug}?sort=${k}`} className={`rounded-full px-3 py-1 ${sort === k ? 'bg-gray-900 text-white' : 'bg-gray-100'}`}>{l}</Link>)}</div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{res?.data.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {res && res.data.length === 0 && <p className="text-gray-500">Bu kategoride ürün yok.</p>}
      {meta && meta.totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((n) => <Link key={n} href={`/category/${slug}?sort=${sort}&page=${n}`} className={`rounded-lg px-3 py-1 ${n === meta.page ? 'bg-gray-900 text-white' : 'bg-gray-100'}`}>{n}</Link>)}
        </div>
      )}
    </>
  );
}
