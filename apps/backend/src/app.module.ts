import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import type Redis from 'ioredis';
import { validateEnv } from './config/env.validation';
import { PrismaModule } from './prisma/prisma.module';
import { REDIS, RedisModule } from './redis/redis.module';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { CartModule } from './cart/cart.module';
import { AddressModule } from './address/address.module';
import { OrderModule } from './order/order.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'], validate: validateEnv }),
    PrismaModule,
    RedisModule,
    // Rate limiting: sayaçlar Redis'te (çoklu instance'ta tutarlı). Auth uçlarında daha sıkı limit "auth" adlı throttler ile.
    ThrottlerModule.forRootAsync({
      inject: [ConfigService, REDIS],
      useFactory: (config: ConfigService, redis: Redis) => ({
        throttlers: [
          { name: 'default', ttl: 60_000, limit: Number(config.get('THROTTLE_LIMIT') ?? 120) },
          { name: 'auth', ttl: 60_000, limit: Number(config.get('AUTH_THROTTLE_LIMIT') ?? 10), skipIf: (ctx) => !ctx.switchToHttp().getRequest<{ path: string }>().path.startsWith('/api/v1/auth') },
        ],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    }), AuthModule, CatalogModule, CartModule, AddressModule, OrderModule],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
