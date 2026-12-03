import type { ApiResponse, PaginationMeta } from '@eticaret/shared-types';

/** Sunucu tarafı (RSC) için: API'ye doğrudan istek, ISR için revalidate süresiyle. */
const BASE = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export async function fetchApi<T>(path: string, revalidate = 60): Promise<{ data: T; meta?: PaginationMeta } | null> {
  try {
    const res = await fetch(`${BASE}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<T>;
    return json.success ? { data: json.data, meta: json.meta } : null;
  } catch {
    return null; // API erişilemezse (build anı dahil) sayfa boş durumla render edilir
  }
}
