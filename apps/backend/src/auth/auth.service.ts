import { ConflictException, ForbiddenException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcryptjs';
import type Redis from 'ioredis';
import type { User } from '@eticaret/database';
import type { AuthResult, AuthTokens, AuthUser, Role } from '@eticaret/shared-types';
import { PrismaService } from '../prisma/prisma.module';
import { REDIS } from '../redis/redis.module';
import { OAuthProfile, OAuthVerifier } from './oauth-verifier.service';
import { DeviceTokenDto, LoginDto, OAuthDto, RegisterDto } from './dto/auth.dto';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
const refreshKey = (userId: string, tokenId: string): string => `refresh_token:${userId}:${tokenId}`;

interface RefreshPayload {
  sub: string;
  jti: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly oauth: OAuthVerifier,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const email = dto.email.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) throw new ConflictException('Bu e-posta ile kayıtlı bir hesap var.');
    const user = await this.prisma.user.create({
      data: { email, passwordHash: await bcrypt.hash(dto.password, 12), firstName: dto.firstName, lastName: dto.lastName, phone: dto.phone },
    });
    return this.issue(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    // Kullanıcı yoksa/sosyal hesapsa da hash karşılaştır: zamanlama farkıyla hesap keşfini zorlaştırır.
    const hash = user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
    const ok = await bcrypt.compare(dto.password, hash);
    if (!user || !user.passwordHash || !ok) throw new UnauthorizedException('E-posta veya şifre hatalı.');
    return this.issue(user);
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(refreshToken, { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET') });
    } catch {
      throw new UnauthorizedException('Geçersiz refresh token.');
    }
    // Rotasyon: eski token tek kullanımlık (atomik silme).
    const removed = await this.redis.del(refreshKey(payload.sub, payload.jti));
    if (removed !== 1) throw new UnauthorizedException('Refresh token geçersiz veya kullanılmış.');
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('Kullanıcı bulunamadı.');
    return this.issue(user);
  }

  loginWithGoogle(dto: OAuthDto): Promise<AuthResult> {
    return this.oauth.verifyGoogle(dto.idToken).then((p) => this.socialLogin('googleId', p, dto));
  }

  loginWithApple(dto: OAuthDto): Promise<AuthResult> {
    return this.oauth.verifyApple(dto.idToken).then((p) => this.socialLogin('appleId', p, dto));
  }

  async saveDeviceToken(userId: string, dto: DeviceTokenDto): Promise<void> {
    await this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { token: dto.token, platform: dto.platform, userId },
      update: { userId, platform: dto.platform },
    });
  }

  private async socialLogin(field: 'googleId' | 'appleId', p: OAuthProfile, dto: OAuthDto): Promise<AuthResult> {
    let user = await this.prisma.user.findFirst({ where: field === 'googleId' ? { googleId: p.subject } : { appleId: p.subject } });
    if (!user) {
      if (!p.email) throw new UnauthorizedException('Sağlayıcıdan e-posta alınamadı.');
      const email = p.email.toLowerCase();
      const existing = await this.prisma.user.findUnique({ where: { email } });
      if (existing) {
        // Doğrulanmamış e-postayla mevcut hesabı ele geçirmeyi engelle.
        if (!p.emailVerified) throw new UnauthorizedException('E-posta doğrulanmamış.');
        user = await this.prisma.user.update({ where: { id: existing.id }, data: { [field]: p.subject } });
      } else {
        user = await this.prisma.user.create({
          data: {
            email,
            [field]: p.subject,
            firstName: dto.firstName ?? p.firstName ?? '',
            lastName: dto.lastName ?? p.lastName ?? '',
          },
        });
      }
    }
    return this.issue(user);
  }

  private async issue(user: User): Promise<AuthResult> {
    return { ...(await this.signTokens(user)), user: this.toAuthUser(user) };
  }

  private async signTokens(user: User): Promise<AuthTokens> {
    const jti = randomUUID();
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync({ sub: user.id, role: user.role }, { secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'), expiresIn: '15m' }),
      this.jwt.signAsync({ sub: user.id, jti }, { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'), expiresIn: REFRESH_TTL_SECONDS }),
    ]);
    await this.redis.set(refreshKey(user.id, jti), '1', 'EX', REFRESH_TTL_SECONDS);
    return { accessToken, refreshToken };
  }

  private toAuthUser(u: User): AuthUser {
    return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, phone: u.phone, role: u.role as Role };
  }

  /**
   * Hesabı siler: kişisel veriler temizlenir, siparişler yasal saklama için anonimleştirilmiş kullanıcıya bağlı kalır.
   * Not: Apple ile girişte Apple'ın token revoke API'si (REST) de çağrılmalıdır (bkz. docs/RELEASE.md).
   */
  async deleteAccount(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Kullanıcı bulunamadı.');
    if (user.role !== 'CUSTOMER') throw new ForbiddenException('Yönetici hesapları uygulama içinden silinemez.');
    await this.prisma.$transaction([
      this.prisma.address.deleteMany({ where: { userId } }),
      this.prisma.deviceToken.deleteMany({ where: { userId } }),
      this.prisma.review.deleteMany({ where: { userId } }),
      this.prisma.user.update({
        where: { id: userId },
        data: { email: `deleted-${userId}@deleted.invalid`, passwordHash: null, appleId: null, googleId: null, phone: null, firstName: 'Silinmiş', lastName: 'Kullanıcı' },
      }),
    ]);
    // Oturumları kapat (refresh token'lar) ve sepeti sil.
    const keys = await this.redis.keys(`refresh_token:${userId}:*`);
    await this.redis.del(...keys, `cart:${userId}`);
  }
}
