import type { ApiResponse, AuthResult, AuthUser, PaginationMeta } from '@eticaret/shared-types';

export class ApiClientError extends Error {
  constructor(public readonly code: string, message: string, public readonly status?: number, public readonly details: unknown[] = []) {
    super(message);
  }
}

export interface ClientApiOptions {
  baseUrl: string;
  /** localStorage anahtar öneki (web ve admin oturumları ayrı kalsın). */
  prefix: string;
  /** Misafir sepeti için X-Guest-Session-Id gönder. */
  guest?: boolean;
  onSessionExpired?: () => void;
}

const ls = {
  get: (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* özel mod */ } },
  del: (k: string): void => { try { localStorage.removeItem(k); } catch { /* özel mod */ } },
};

export function createClientApi({ baseUrl, prefix, guest, onSessionExpired }: ClientApiOptions) {
  const K = { access: `${prefix}:access`, refresh: `${prefix}:refresh`, user: `${prefix}:user`, guest: `${prefix}:guest` };

  const session = {
    user(): AuthUser | null {
      const raw = ls.get(K.user);
      return raw && ls.get(K.access) ? (JSON.parse(raw) as AuthUser) : null;
    },
    save(r: AuthResult): void { ls.set(K.access, r.accessToken); ls.set(K.refresh, r.refreshToken); ls.set(K.user, JSON.stringify(r.user)); },
    clear(): void { ls.del(K.access); ls.del(K.refresh); ls.del(K.user); },
  };

  const guestId = (): string => {
    let id = ls.get(K.guest);
    if (!id) { id = crypto.randomUUID(); ls.set(K.guest, id); }
    return id;
  };

  let refreshing: Promise<boolean> | null = null;
  const refresh = (): Promise<boolean> => (refreshing ??= (async () => {
    const refreshToken = ls.get(K.refresh);
    if (!refreshToken) return false;
    const res = await fetch(`${baseUrl}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }) });
    const body = (await res.json().catch(() => null)) as ApiResponse<AuthResult> | null;
    if (!body?.success) return false;
    session.save(body.data);
    return true;
  })().finally(() => { refreshing = null; }));

  async function raw<T>(method: string, path: string, body?: unknown, query?: object, retry = true): Promise<{ data: T; meta?: PaginationMeta }> {
    const qs = query ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = ls.get(K.access);
    if (token) headers.Authorization = `Bearer ${token}`;
    if (guest) headers['X-Guest-Session-Id'] = guestId();
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}${qs}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new ApiClientError('NETWORK_ERROR', 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
    }
    if (res.status === 401 && retry && !path.startsWith('/auth/') && ls.get(K.refresh)) {
      if (await refresh()) return raw<T>(method, path, body, query, false);
      session.clear();
      onSessionExpired?.();
    }
    const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;
    if (!json) throw new ApiClientError('UNKNOWN', 'Beklenmeyen bir hata oluştu.', res.status);
    if (!json.success) throw new ApiClientError(json.error.code, json.error.message, res.status, json.error.details);
    return { data: json.data, meta: json.meta };
  }

  const api = {
    get: <T>(path: string, query?: object) => raw<T>('GET', path, undefined, query).then((r) => r.data),
    page: <T>(path: string, query?: object) => raw<T[]>('GET', path, undefined, query).then((r) => ({ items: r.data, meta: r.meta as PaginationMeta })),
    post: <T>(path: string, body?: object) => raw<T>('POST', path, body ?? {}).then((r) => r.data),
    patch: <T>(path: string, body?: object) => raw<T>('PATCH', path, body ?? {}).then((r) => r.data),
    delete: <T>(path: string) => raw<T>('DELETE', path).then((r) => r.data),
  };
  return { api, session };
}
