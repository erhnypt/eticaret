import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MockProvider } from './mock.provider';
import { PaymentProvider } from './payment.types';
import { StripeProvider } from './stripe.provider';

@Injectable()
export class PaymentService {
  readonly provider: PaymentProvider;
  constructor(config: ConfigService, stripe: StripeProvider, readonly mock: MockProvider) {
    this.provider = (config.get<string>('PAYMENT_PROVIDER') ?? 'mock') === 'stripe' ? stripe : mock;
  }
}
