import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ProductDetail, ProductListItem } from '@eticaret/shared-types';
import { AddToCart } from '@/components/AddToCart';
import { fetchApi } from '@/lib/server-api';
import { SITE_URL } from '@/lib/format';

export const revalidate = 60; // ISR: ürün detayı 60 sn'de bir yeniden üretilir
export const dynamicParams = true;

export async function generateStaticParams() {
  const res = await fetchApi<ProductListItem[]>('/products?limit=100');
  return (res?.data ?? []).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await fetchApi<ProductDetail>(`/products/${slug}`))?.data;
  if (!p) return {};
  return {
    title: p.title,
    description: p.description.slice(0, 160),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.title, description: p.description.slice(0, 160), images: p.imageUrl ? [p.imageUrl] : [] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = (await fetchApi<ProductDetail>(`/products/${slug}`))?.data;
  if (!p) notFound();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    description: p.description,
    image: p.images.map((i) => i.url),
    sku: p.variants[0]?.sku,
    offers: { '@type': 'AggregateOffer', priceCurrency: 'TRY', lowPrice: Math.min(...p.variants.map((v) => v.price)), highPrice: Math.max(...p.variants.map((v) => v.price)), offerCount: p.variants.length,
      availability: p.variants.some((v) => v.stock > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: `${SITE_URL}/product/${p.slug}` },
  };
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="space-y-3">
        {p.images.map((i, idx) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i.id} src={i.url} alt={`${p.title} ${idx + 1}`} width={800} height={800} loading={idx === 0 ? 'eager' : 'lazy'} className="w-full rounded-2xl bg-gray-100 object-cover" />
        ))}
      </div>
      <div>
        <p className="text-sm text-gray-500">{p.category.name}</p>
        <h1 className="mb-4 text-3xl font-extrabold">{p.title}</h1>
        <AddToCart variants={p.variants} basePrice={p.basePrice} />
        <p className="mt-8 leading-7 text-gray-700">{p.description}</p>
      </div>
    </div>
  );
}
