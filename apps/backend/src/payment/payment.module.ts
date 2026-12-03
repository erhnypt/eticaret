import { Module } from '@nestjs/common';
import { MockProvider } from './mock.provider';
import { PaymentService } from './payment.service';
import { StripeProvider } from './stripe.provider';

@Module({ providers: [StripeProvider, MockProvider, PaymentService], exports: [PaymentService] })
export class PaymentModule {}
