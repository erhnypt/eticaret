import type { MetadataRoute } from 'next';
import type { CategoryNode, ProductListItem } from '@eticaret/shared-types';
import { fetchApi } from '@/lib/server-api';
import { SITE_URL } from '@/lib/format';

export const revalidate = 3600;
const flat = (n: CategoryNode[]): CategoryNode[] => n.flatMap((c) => [c, ...flat(c.children)]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, products] = await Promise.all([fetchApi<CategoryNode[]>('/categories', 3600), fetchApi<ProductListItem[]>('/products?limit=100', 3600)]);
  return [
    { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
    ...flat(cats?.data ?? []).map((c) => ({ url: `${SITE_URL}/category/${c.slug}`, changeFrequency: 'daily' as const, priority: 0.7 })),
    ...(products?.data ?? []).map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];
}
