import { BadRequestException, HttpStatus, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomInt } from 'crypto';
import { Prisma } from '@eticaret/database';
import type { CheckoutResult, OrderDto, OrderStatus, ShippingAddressSnapshot } from '@eticaret/shared-types';
import { CartService } from '../cart/cart.service';
import { AppException } from '../common/filters/all-exceptions.filter';
import { Paginated } from '../common/interceptors/response.interceptor';
import { PaymentService } from '../payment/payment.service';
import { PrismaService } from '../prisma/prisma.module';
import { CheckoutDto, OrderListQueryDto, UpdateOrderStatusDto } from './dto/order.dto';

const orderInclude = { items: true } satisfies Prisma.OrderInclude;
type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

/** Durum makinesi: izin verilen geçişler. */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['PREPARING', 'CANCELLED', 'REFUNDED'],
  PREPARING: ['SHIPPED', 'CANCELLED', 'REFUNDED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: ['REFUNDED'],
  CANCELLED: [],
  REFUNDED: [],
};
/** Bu durumlardan iptal edilirse ayrılan stok geri bırakılır. */
const RESTOCK_FROM: OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'PREPARING'];

@Injectable()
export class OrderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderService.name);
  private sweeper?: NodeJS.Timeout;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cart: CartService,
    private readonly payments: PaymentService,
    private readonly config: ConfigService,
  ) {}

  onModuleInit(): void {
    if (this.config.get<string>('DISABLE_ORDER_SWEEP') === 'true') return;
    this.sweeper = setInterval(() => void this.sweepExpired(), 60_000);
    this.sweeper.unref();
  }
  onModuleDestroy(): void {
    if (this.sweeper) clearInterval(this.sweeper);
  }

  async checkout(userId: string, dto: CheckoutDto): Promise<CheckoutResult> {
    const address = await this.prisma.address.findFirst({ where: { id: dto.addressId, userId } });
    if (!address) throw new NotFoundException('Adres bulunamadı.');
    const cartKey = `cart:${userId}`;
    const raw = await this.cart.raw(cartKey);
    if (raw.size === 0) throw new AppException('CART_EMPTY', 'Sepetiniz boş.', HttpStatus.BAD_REQUEST);

    const snapshot: ShippingAddressSnapshot = {
      title: address.title, fullName: address.fullName, phone: address.phone, city: address.city,
      district: address.district, addressLine: address.addressLine, zipCode: address.zipCode,
    };
    const threshold = new Prisma.Decimal(this.config.get<string>('FREE_SHIPPING_THRESHOLD') ?? '500');
    const flat = new Prisma.Decimal(this.config.get<string>('SHIPPING_COST') ?? '49.90');

    // Stok rezervasyonu + sipariş tek transaction'da. Koşullu UPDATE satır kilidi alır:
    // aynı son ürünü iki istek aynı anda alamaz (ADR: pessimistic locking).
    const order = await this.prisma.$transaction(async (tx) => {
      const ids = [...raw.keys()].sort(); // tutarlı kilit sırası → deadlock önleme
      const variants = await tx.productVariant.findMany({ where: { id: { in: ids } }, include: { product: true } });
      if (variants.length !== ids.length || variants.some((v) => !v.product.isActive)) {
        throw new AppException('ITEM_UNAVAILABLE', 'Sepetteki bazı ürünler artık satışta değil.', HttpStatus.CONFLICT);
      }
      let subtotal = new Prisma.Decimal(0);
      for (const id of ids) {
        const v = variants.find((x) => x.id === id)!;
        const qty = raw.get(id)!;
        const { count } = await tx.productVariant.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
        if (count === 0) throw new AppException('OUT_OF_STOCK', `"${v.product.title} (${v.name})" stokta kalmadı.`, HttpStatus.CONFLICT, [{ variantId: id }]);
        subtotal = subtotal.add(v.price.mul(qty));
      }
      const shipping = subtotal.gte(threshold) ? new Prisma.Decimal(0) : flat;
      return tx.order.create({
        data: {
          orderNumber: `ORD-${new Date().getFullYear()}-${randomInt(10_000_000, 99_999_999)}`,
          userId,
          totalAmount: subtotal.add(shipping),
          shippingCost: shipping,
          shippingAddress: snapshot as unknown as Prisma.InputJsonValue,
          items: {
            create: ids.map((id) => {
              const v = variants.find((x) => x.id === id)!;
              return { productVariantId: id, productTitle: v.product.title, variantName: v.name, quantity: raw.get(id)!, unitPrice: v.price };
            }),
          },
        },
        include: orderInclude,
      });
    });

    const web = this.config.get<string>('WEB_URL') ?? 'http://localhost:3000';
    try {
      const lines = order.items.map((i) => ({ name: `${i.productTitle} (${i.variantName})`, unitAmount: Math.round(Number(i.unitPrice) * 100), quantity: i.quantity }));
      if (order.shippingCost.gt(0)) lines.push({ name: 'Kargo', unitAmount: Math.round(Number(order.shippingCost) * 100), quantity: 1 });
      const session = await this.payments.provider.createCheckout({
        orderId: order.id,
        orderNumber: order.orderNumber,
        lines,
        successUrl: dto.successUrl ?? `${web}/orders/${order.id}?paid=1`,
        cancelUrl: dto.cancelUrl ?? `${web}/cart`,
      });
      const updated = await this.prisma.order.update({ where: { id: order.id }, data: { paymentId: session.paymentId }, include: orderInclude });
      return { order: this.toDto(updated), payment: { provider: this.payments.provider.name, paymentId: session.paymentId, redirectUrl: session.redirectUrl } };
    } catch (e) {
      this.logger.error(`Ödeme oturumu açılamadı (${order.orderNumber}): ${String(e)}`);
      await this.cancelAndRestock(order.id, ['PENDING_PAYMENT']);
      throw new AppException('PAYMENT_PROVIDER_ERROR', 'Ödeme başlatılamadı, lütfen tekrar deneyin.', HttpStatus.BAD_GATEWAY);
    }
  }

  async listForUser(userId: string, q: OrderListQueryDto): Promise<Paginated<OrderDto>> {
    return this.paginate({ userId, ...(q.status ? { status: q.status } : {}) }, q);
  }

  async listAll(q: OrderListQueryDto): Promise<Paginated<OrderDto>> {
    return this.paginate(q.status ? { status: q.status } : {}, q);
  }

  async getForUser(userId: string, id: string): Promise<OrderDto> {
    const o = await this.prisma.order.findFirst({ where: { id, userId }, include: orderInclude });
    if (!o) throw new NotFoundException('Sipariş bulunamadı.');
    return this.toDto(o);
  }

  async cancelByUser(userId: string, id: string): Promise<OrderDto> {
    await this.getForUser(userId, id);
    if (!(await this.cancelAndRestock(id, ['PENDING_PAYMENT']))) throw new BadRequestException('Yalnızca ödeme bekleyen siparişler iptal edilebilir.');
    return this.getForUser(userId, id);
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto): Promise<OrderDto> {
    const o = await this.prisma.order.findUnique({ where: { id } });
    if (!o) throw new NotFoundException('Sipariş bulunamadı.');
    const from = o.status as OrderStatus;
    if (!TRANSITIONS[from].includes(dto.status)) throw new AppException('INVALID_TRANSITION', `${from} → ${dto.status} geçişi geçersiz.`, HttpStatus.CONFLICT);
    if (dto.status === 'SHIPPED' && !(dto.trackingNumber ?? o.trackingNumber)) throw new BadRequestException('Kargoya vermek için takip numarası gerekli.');

    if (dto.status === 'CANCELLED') {
      if (!(await this.cancelAndRestock(id, RESTOCK_FROM))) throw new AppException('STALE_STATUS', 'Sipariş durumu değişmiş, tekrar deneyin.', HttpStatus.CONFLICT);
    } else {
      const { count } = await this.prisma.order.updateMany({
        where: { id, status: from },
        data: { status: dto.status, ...(dto.trackingNumber ? { trackingNumber: dto.trackingNumber } : {}) },
      });
      if (count === 0) throw new AppException('STALE_STATUS', 'Sipariş durumu değişmiş, tekrar deneyin.', HttpStatus.CONFLICT);
    }
    return this.toDto(await this.prisma.order.findUniqueOrThrow({ where: { id }, include: orderInclude }));
  }

  /** Ödeme sağlayıcı webhook'u: başarılı ödeme. Idempotent. */
  async handlePaymentSucceeded(paymentId: string, amount?: number): Promise<void> {
    const o = await this.prisma.order.findFirst({ where: { paymentId } });
    if (!o) return this.logger.warn(`Bilinmeyen paymentId: ${paymentId}`);
    if (amount !== undefined && Math.abs(amount - Number(o.totalAmount)) > 0.005) {
      return this.logger.error(`Tutar uyuşmazlığı: sipariş ${o.orderNumber} ${o.totalAmount} ≠ ${amount}; işaretlenmedi.`);
    }
    const { count } = await this.prisma.order.updateMany({ where: { id: o.id, status: 'PENDING_PAYMENT' }, data: { status: 'PAID' } });
    if (count === 1) await this.cart.clear(`cart:${o.userId}`);
    else if (o.status === 'CANCELLED') this.logger.error(`İptal edilmiş siparişe ödeme geldi (${o.orderNumber}); iade gerekli.`);
  }

  /** Ödeme başarısız/süresi doldu: siparişi iptal et, stoğu geri bırak. */
  async handlePaymentFailed(paymentId: string): Promise<void> {
    const o = await this.prisma.order.findFirst({ where: { paymentId } });
    if (o) await this.cancelAndRestock(o.id, ['PENDING_PAYMENT']);
  }

  /** Süresi dolan ödeme bekleyen siparişleri iptal eder. */
  async sweepExpired(): Promise<number> {
    const cutoff = new Date(Date.now() - 35 * 60_000);
    const stale = await this.prisma.order.findMany({ where: { status: 'PENDING_PAYMENT', createdAt: { lt: cutoff } }, select: { id: true } });
    let n = 0;
    for (const { id } of stale) if (await this.cancelAndRestock(id, ['PENDING_PAYMENT'])) n++;
    if (n) this.logger.log(`${n} süresi dolmuş sipariş iptal edildi.`);
    return n;
  }

  /** Atomik: yalnızca izin verilen durumdaysa iptal eder ve stoğu iade eder. */
  private async cancelAndRestock(orderId: string, from: OrderStatus[]): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: { id: orderId, status: { in: from } }, data: { status: 'CANCELLED' } });
      if (count === 0) return false;
      const items = await tx.orderItem.findMany({ where: { orderId } });
      for (const i of items) await tx.productVariant.update({ where: { id: i.productVariantId }, data: { stock: { increment: i.quantity } } });
      return true;
    });
  }

  private async paginate(where: Prisma.OrderWhereInput, q: OrderListQueryDto): Promise<Paginated<OrderDto>> {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    ]);
    return new Paginated(rows.map((o) => this.toDto(o)), { page, limit, total, totalPages: Math.ceil(total / limit) });
  }

  private toDto(o: OrderWithItems): OrderDto {
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      totalAmount: Number(o.totalAmount),
      shippingCost: Number(o.shippingCost),
      shippingAddress: o.shippingAddress as unknown as ShippingAddressSnapshot,
      trackingNumber: o.trackingNumber,
      items: o.items.map((i) => ({ id: i.id, productVariantId: i.productVariantId, productTitle: i.productTitle, variantName: i.variantName, quantity: i.quantity, unitPrice: Number(i.unitPrice) })),
      createdAt: o.createdAt.toISOString(),
    };
  }
}
