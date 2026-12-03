export interface CheckoutLine {
  name: string;
  /** Kuruş cinsinden birim fiyat. */
  unitAmount: number;
  quantity: number;
}

export interface CreateCheckoutInput {
  orderId: string;
  orderNumber: string;
  lines: CheckoutLine[];
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutSession {
  paymentId: string;
  redirectUrl: string;
}

export interface PaymentEvent {
  type: 'succeeded' | 'failed';
  paymentId: string;
  /** TL cinsinden tahsil edilen tutar (biliniyorsa). */
  amount?: number;
}

/** Strategy: İyzico/Stripe/... bu arayüzü uygular. */
export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSession>;
  /** İmzayı doğrular; ilgisiz event için null döner; imza geçersizse throw eder. */
  parseWebhook(rawBody: Buffer, headers: Record<string, string | string[] | undefined>): PaymentEvent | null;
}
