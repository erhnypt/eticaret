import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type Redis from 'ioredis';
import type { CartDto, CartItemDto } from '@eticaret/shared-types';
import { AppException } from '../common/filters/all-exceptions.filter';
import { PrismaService } from '../prisma/prisma.module';
import { REDIS } from '../redis/redis.module';
import { HttpStatus } from '@nestjs/common';

const CART_TTL_SECONDS = 30 * 24 * 60 * 60;

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService, @Inject(REDIS) private readonly redis: Redis) {}

  /** Ham sepet: variantId -> adet. */
  async raw(key: string): Promise<Map<string, number>> {
    const h = await this.redis.hgetall(key);
    return new Map(Object.entries(h).map(([id, q]) => [id, Number(q)]));
  }

  async clear(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async add(key: string, variantId: string, quantity: number): Promise<CartDto> {
    const current = Number((await this.redis.hget(key, variantId)) ?? 0);
    await this.assertStock(variantId, current + quantity);
    await this.redis.hset(key, variantId, current + quantity);
    await this.redis.expire(key, CART_TTL_SECONDS);
    return this.get(key);
  }

  async setQuantity(key: string, variantId: string, quantity: number): Promise<CartDto> {
    if ((await this.redis.hexists(key, variantId)) !== 1) throw new NotFoundException('Ürün sepette yok.');
    await this.assertStock(variantId, quantity);
    await this.redis.hset(key, variantId, quantity);
    await this.redis.expire(key, CART_TTL_SECONDS);
    return this.get(key);
  }

  async remove(key: string, variantId: string): Promise<CartDto> {
    await this.redis.hdel(key, variantId);
    return this.get(key);
  }

  /** Misafir sepetini üye sepetine ekler (adetler toplanır, stokla sınırlanır). */
  async merge(guestSessionId: string, userId: string): Promise<void> {
    const guestKey = `cart:${guestSessionId}`;
    const userKey = `cart:${userId}`;
    if (guestKey === userKey) return;
    const guest = await this.raw(guestKey);
    if (guest.size === 0) return;
    const user = await this.raw(userKey);
    const variants = await this.prisma.productVariant.findMany({ where: { id: { in: [...guest.keys()] }, product: { isActive: true } }, select: { id: true, stock: true } });
    for (const v of variants) {
      const qty = Math.min((guest.get(v.id) ?? 0) + (user.get(v.id) ?? 0), 99, Math.max(v.stock, 1));
      await this.redis.hset(userKey, v.id, qty);
    }
    await this.redis.expire(userKey, CART_TTL_SECONDS);
    await this.redis.del(guestKey);
  }

  async get(key: string): Promise<CartDto> {
    const raw = await this.raw(key);
    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: [...raw.keys()] } },
      include: { product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } } },
    });
    const items: CartItemDto[] = [];
    for (const v of variants) {
      if (!v.product.isActive) continue;
      const quantity = raw.get(v.id) ?? 0;
      const unitPrice = Number(v.price);
      items.push({
        variantId: v.id,
        productId: v.productId,
        productTitle: v.product.title,
        productSlug: v.product.slug,
        variantName: v.name,
        attributes: v.attributes as Record<string, string>,
        imageUrl: v.product.images[0]?.url ?? null,
        unitPrice,
        quantity,
        lineTotal: Math.round(unitPrice * quantity * 100) / 100,
        stock: v.stock,
        issue: v.stock <= 0 ? 'OUT_OF_STOCK' : quantity > v.stock ? 'INSUFFICIENT_STOCK' : null,
      });
    }
    // Silinmiş/pasif ürünleri sepetten temizle.
    const live = new Set(items.map((i) => i.variantId));
    const stale = [...raw.keys()].filter((id) => !live.has(id));
    if (stale.length) await this.redis.hdel(key, ...stale);
    return {
      items,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100,
      hasIssues: items.some((i) => i.issue !== null),
    };
  }

  private async assertStock(variantId: string, wanted: number): Promise<void> {
    const v = await this.prisma.productVariant.findUnique({ where: { id: variantId }, include: { product: { select: { isActive: true } } } });
    if (!v || !v.product.isActive) throw new NotFoundException('Ürün varyantı bulunamadı.');
    if (v.stock < wanted) throw new AppException('OUT_OF_STOCK', 'Seçilen ürün varyantı stokta kalmadı.', HttpStatus.CONFLICT, [{ variantId, stock: v.stock }]);
  }
}
