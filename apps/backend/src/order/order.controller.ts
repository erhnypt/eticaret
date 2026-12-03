import { Body, Controller, Get, Header, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, RawBodyRequest, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { CheckoutResult, OrderDto } from '@eticaret/shared-types';
import { CurrentUser, JwtUser, Public, Roles } from '../common/decorators';
import { AppException } from '../common/filters/all-exceptions.filter';
import { Paginated } from '../common/interceptors/response.interceptor';
import { PaymentService } from '../payment/payment.service';
import { CheckoutDto, OrderListQueryDto, UpdateOrderStatusDto } from './dto/order.dto';
import { OrderService } from './order.service';

@Controller('orders')
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Post('checkout')
  checkout(@CurrentUser() u: JwtUser, @Body() dto: CheckoutDto): Promise<CheckoutResult> {
    return this.orders.checkout(u.id, dto);
  }

  @Get()
  list(@CurrentUser() u: JwtUser, @Query() q: OrderListQueryDto): Promise<Paginated<OrderDto>> {
    return this.orders.listForUser(u.id, q);
  }

  @Get(':id')
  get(@CurrentUser() u: JwtUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderDto> {
    return this.orders.getForUser(u.id, id);
  }

  @Post(':id/cancel') @HttpCode(200)
  cancel(@CurrentUser() u: JwtUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderDto> {
    return this.orders.cancelByUser(u.id, id);
  }
}

@Roles('ADMIN', 'SUPER_ADMIN')
@Controller('admin/orders')
export class AdminOrderController {
  constructor(private readonly orders: OrderService) {}

  @Get()
  list(@Query() q: OrderListQueryDto): Promise<Paginated<OrderDto>> {
    return this.orders.listAll(q);
  }

  @Patch(':id/status')
  status(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrderStatusDto): Promise<OrderDto> {
    return this.orders.updateStatus(id, dto);
  }
}

@SkipThrottle() // sağlayıcı webhook'ları yüksek hacimli olabilir; imza doğrulaması zaten var
@Controller('payments')
export class PaymentController {
  constructor(private readonly orders: OrderService, private readonly payments: PaymentService, private readonly config: ConfigService) {}

  /** Sağlayıcı çağrısı: imza ham gövde üzerinden doğrulanır. */
  @Public() @Post('webhook') @HttpCode(200)
  async webhook(@Req() req: RawBodyRequest<Request>): Promise<{ received: true }> {
    if (!req.rawBody) throw new AppException('NO_RAW_BODY', 'Ham gövde alınamadı.', 400);
    const event = this.payments.provider.parseWebhook(req.rawBody, req.headers);
    if (event?.type === 'succeeded') await this.orders.handlePaymentSucceeded(event.paymentId, event.amount);
    else if (event?.type === 'failed') await this.orders.handlePaymentFailed(event.paymentId);
    return { received: true };
  }

  /** Ödeme sonrası yönlendirme hedefi: mobil WebView bu URL'yi yakalar, web'de basit bilgi sayfasıdır. */
  @Public() @Get('return') @Header('Content-Type', 'text/html; charset=utf-8')
  paymentReturn(@Query('status') status: string, @Res() res: Response): void {
    const ok = status === 'success';
    res.send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;text-align:center;padding:3rem"><h2>${ok ? 'Ödemeniz alındı' : 'Ödeme tamamlanmadı'}</h2><p>Uygulamaya dönebilirsiniz.</p></body>`);
  }

  /** Yalnızca PAYMENT_PROVIDER=mock iken: ödemeyi simüle eden sayfa (geliştirme). */
  @Public() @Get('mock/:paymentId/pay') @Header('Content-Type', 'text/html; charset=utf-8')
  async mockPay(@Param('paymentId') paymentId: string, @Query('success') success: string, @Query('cancel') cancel: string, @Query('fail') fail: string | undefined, @Res() res: Response): Promise<void> {
    if (this.payments.provider.name !== 'mock' || this.config.get('NODE_ENV') === 'production') throw new AppException('NOT_FOUND', 'Bulunamadı.', 404);
    const ok = fail === undefined;
    if (ok) await this.orders.handlePaymentSucceeded(paymentId);
    else await this.orders.handlePaymentFailed(paymentId);
    const target = ok ? success : cancel;
    res.send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;text-align:center;padding:3rem"><h2>${ok ? 'Ödeme başarılı (mock)' : 'Ödeme iptal (mock)'}</h2><a href="${encodeURI(target ?? '#')}">Devam et</a></body>`);
  }
}
