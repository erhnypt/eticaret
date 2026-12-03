'use client';
import { createClientApi } from '@eticaret/ui/client-api';
import { useAuth } from './auth-store';

export const { api, session } = createClientApi({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1',
  prefix: 'web',
  guest: true,
  onSessionExpired: () => useAuth.getState().logout(),
});
