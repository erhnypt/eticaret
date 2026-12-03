import Link from 'next/link';
import type { ProductListItem } from '@eticaret/shared-types';
import { formatPrice } from '@/lib/format';

export function ProductCard({ p }: { p: ProductListItem }) {
  return (
    <Link href={`/product/${p.slug}`} className="group block overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:shadow-md">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.imageUrl ? <img src={p.imageUrl} alt={p.title} width={400} height={400} loading="lazy" className="aspect-square w-full bg-gray-100 object-cover" /> : <div className="aspect-square bg-gray-100" />}
      <div className="p-3"><h3 className="line-clamp-2 text-sm text-gray-800 group-hover:underline">{p.title}</h3><p className="mt-1 font-bold">{formatPrice(p.basePrice)}</p></div>
    </Link>
  );
}
