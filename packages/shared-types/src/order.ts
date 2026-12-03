import type { AddressDto } from './address';
import type { OrderStatus } from './enums';

export type ShippingAddressSnapshot = Omit<AddressDto, 'id' | 'isDefault'>;

export interface OrderItemDto {
  id: string;
  productVariantId: string;
  productTitle: string;
  variantName: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  shippingCost: number;
  shippingAddress: ShippingAddressSnapshot;
  trackingNumber: string | null;
  items: OrderItemDto[];
  createdAt: string;
}

export interface CheckoutRequest {
  addressId: string;
  /** Ödeme sonrası dönülecek adresler (mobilde deep link olabilir). */
  successUrl?: string;
  cancelUrl?: string;
}

export interface CheckoutResult {
  order: OrderDto;
  payment: { provider: string; paymentId: string; redirectUrl: string };
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
  trackingNumber?: string;
}
