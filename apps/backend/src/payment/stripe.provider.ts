import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { CheckoutSession, CreateCheckoutInput, PaymentEvent, PaymentProvider } from './payment.types';

@Injectable()
export class StripeProvider implements PaymentProvider {
  readonly name = 'stripe';
  private client?: Stripe;

  constructor(private readonly config: ConfigService) {}

  private get stripe(): Stripe {
    return (this.client ??= new Stripe(this.config.getOrThrow<string>('STRIPE_SECRET_KEY')));
  }

  async createCheckout(i: CreateCheckoutInput): Promise<CheckoutSession> {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: i.orderId,
      metadata: { orderId: i.orderId, orderNumber: i.orderNumber },
      success_url: i.successUrl,
      cancel_url: i.cancelUrl,
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      line_items: i.lines.map((l) => ({
        quantity: l.quantity,
        price_data: { currency: 'try', unit_amount: l.unitAmount, product_data: { name: l.name } },
      })),
    });
    if (!session.url) throw new Error('Stripe checkout URL alınamadı.');
    return { paymentId: session.id, redirectUrl: session.url };
  }

  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): PaymentEvent | null {
    const sig = headers['stripe-signature'];
    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, String(sig), this.config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET'));
    } catch {
      throw new BadRequestException('Webhook imzası geçersiz.');
    }
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        const s = event.data.object;
        return s.payment_status === 'paid' ? { type: 'succeeded', paymentId: s.id, amount: (s.amount_total ?? 0) / 100 } : null;
      }
      case 'checkout.session.async_payment_failed':
      case 'checkout.session.expired':
        return { type: 'failed', paymentId: event.data.object.id };
      default:
        return null;
    }
  }
}
