import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import { CheckoutSession, CreateCheckoutInput, PaymentEvent, PaymentProvider } from './payment.types';

/** Geliştirme/test sağlayıcısı: webhook gövdesi HMAC-SHA256 (x-mock-signature) ile imzalanır. */
@Injectable()
export class MockProvider implements PaymentProvider {
  readonly name = 'mock';
  constructor(private readonly config: ConfigService) {}

  async createCheckout(i: CreateCheckoutInput): Promise<CheckoutSession> {
    const paymentId = `mock_${randomUUID()}`;
    const base = this.config.get<string>('API_PUBLIC_URL') ?? 'http://localhost:3001';
    const q = new URLSearchParams({ success: i.successUrl, cancel: i.cancelUrl }).toString();
    return { paymentId, redirectUrl: `${base}/api/v1/payments/mock/${paymentId}/pay?${q}` };
  }

  sign(raw: Buffer | string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('MOCK_WEBHOOK_SECRET')).update(raw).digest('hex');
  }

  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): PaymentEvent | null {
    const got = Buffer.from(String(headers['x-mock-signature'] ?? ''));
    const want = Buffer.from(this.sign(rawBody));
    if (got.length !== want.length || !timingSafeEqual(got, want)) throw new BadRequestException('Webhook imzası geçersiz.');
    const body = JSON.parse(rawBody.toString('utf8')) as PaymentEvent;
    return body.type === 'succeeded' || body.type === 'failed' ? body : null;
  }
}
