import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import type { ApiResponse, AuthResult, PaginationMeta } from '@eticaret/shared-types';
import { getGuestSessionId, storage } from './storage';

const defaultHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${defaultHost}:3001/api/v1`;

export class ApiClientError extends Error {
  constructor(public readonly code: string, message: string, public readonly status?: number, public readonly details: unknown[] = []) {
    super(message);
  }
}

export const tokens = {
  get access(): string | undefined { return storage.getString('accessToken'); },
  get refresh(): string | undefined { return storage.getString('refreshToken'); },
  set(a: string, r: string): void { storage.set('accessToken', a); storage.set('refreshToken', r); },
  clear(): void { storage.remove('accessToken'); storage.remove('refreshToken'); },
};

/** Oturum geçersizleşince store'u bilgilendirmek için (döngüsel import'u önler). */
let onSessionExpired: () => void = () => undefined;
export const setSessionExpiredHandler = (fn: () => void): void => { onSessionExpired = fn; };

export const http = axios.create({ baseURL: API_URL, timeout: 15_000 });

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  config.headers['X-Guest-Session-Id'] = getGuestSessionId();
  const t = tokens.access;
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

let refreshing: Promise<string> | null = null;
async function refreshAccessToken(): Promise<string> {
  const refreshToken = tokens.refresh;
  if (!refreshToken) throw new Error('no refresh token');
  // Refresh tek kullanımlık: eşzamanlı 401'lerde tek istek (single-flight).
  refreshing ??= axios
    .post<ApiResponse<AuthResult>>(`${API_URL}/auth/refresh`, { refreshToken })
    .then((r) => {
      if (!r.data.success) throw new Error('refresh failed');
      tokens.set(r.data.data.accessToken, r.data.data.refreshToken);
      return r.data.data.accessToken;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

http.interceptors.response.use(undefined, async (error: AxiosError) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
  const isAuthCall = original?.url?.startsWith('/auth/');
  if (error.response?.status === 401 && original && !original._retry && !isAuthCall && tokens.refresh) {
    original._retry = true;
    try {
      original.headers.Authorization = `Bearer ${await refreshAccessToken()}`;
      return http(original);
    } catch {
      tokens.clear();
      onSessionExpired();
    }
  }
  return Promise.reject(error);
});

function toError(e: unknown): ApiClientError {
  if (axios.isAxiosError(e)) {
    const body = e.response?.data as ApiResponse<unknown> | undefined;
    if (body && body.success === false) return new ApiClientError(body.error.code, body.error.message, e.response?.status, body.error.details);
    if (!e.response) return new ApiClientError('NETWORK_ERROR', 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin.');
  }
  return new ApiClientError('UNKNOWN', 'Beklenmeyen bir hata oluştu.');
}

async function unwrap<T>(p: Promise<{ data: ApiResponse<T> }>): Promise<{ data: T; meta?: PaginationMeta }> {
  try {
    const res = await p;
    if (!res.data.success) throw new ApiClientError(res.data.error.code, res.data.error.message);
    return { data: res.data.data, meta: res.data.meta };
  } catch (e) {
    throw e instanceof ApiClientError ? e : toError(e);
  }
}

export const api = {
  get: <T>(url: string, params?: object) => unwrap<T>(http.get(url, { params })).then((r) => r.data),
  page: <T>(url: string, params?: object) => unwrap<T[]>(http.get(url, { params })).then((r) => ({ items: r.data, meta: r.meta! })),
  post: <T>(url: string, body?: object) => unwrap<T>(http.post(url, body)).then((r) => r.data),
  patch: <T>(url: string, body?: object) => unwrap<T>(http.patch(url, body)).then((r) => r.data),
  delete: <T>(url: string) => unwrap<T>(http.delete(url)).then((r) => r.data),
};
