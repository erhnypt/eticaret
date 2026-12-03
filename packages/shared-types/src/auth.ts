import type { Role } from './enums';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult extends AuthTokens {
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface OAuthRequest {
  idToken: string;
  /** Apple yalnızca ilk girişte ad/soyad verir; istemci iletir. */
  firstName?: string;
  lastName?: string;
}

export interface DeviceTokenRequest {
  token: string;
  platform: 'ios' | 'android' | 'web';
}
