import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface OAuthProfile {
  subject: string;
  email?: string;
  emailVerified: boolean;
  firstName?: string;
  lastName?: string;
}

const googleJwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const appleJwks = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'));

@Injectable()
export class OAuthVerifier {
  constructor(private readonly config: ConfigService) {}

  async verifyGoogle(idToken: string): Promise<OAuthProfile> {
    const audience = (this.config.get<string>('GOOGLE_CLIENT_IDS') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    if (!audience.length) throw new UnauthorizedException('Google girişi yapılandırılmamış.');
    try {
      const { payload } = await jwtVerify(idToken, googleJwks, { issuer: ['https://accounts.google.com', 'accounts.google.com'], audience });
      return {
        subject: String(payload.sub),
        email: typeof payload.email === 'string' ? payload.email : undefined,
        emailVerified: payload.email_verified === true || payload.email_verified === 'true',
        firstName: typeof payload.given_name === 'string' ? payload.given_name : undefined,
        lastName: typeof payload.family_name === 'string' ? payload.family_name : undefined,
      };
    } catch {
      throw new UnauthorizedException('Geçersiz Google token.');
    }
  }

  async verifyApple(idToken: string): Promise<OAuthProfile> {
    const audience = this.config.get<string>('APPLE_CLIENT_ID');
    if (!audience) throw new UnauthorizedException('Apple girişi yapılandırılmamış.');
    try {
      const { payload } = await jwtVerify(idToken, appleJwks, { issuer: 'https://appleid.apple.com', audience });
      return {
        subject: String(payload.sub),
        email: typeof payload.email === 'string' ? payload.email : undefined,
        emailVerified: payload.email_verified === true || payload.email_verified === 'true',
      };
    } catch {
      throw new UnauthorizedException('Geçersiz Apple token.');
    }
  }
}
