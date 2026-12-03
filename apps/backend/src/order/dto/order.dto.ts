import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, IsUrl, Max, MaxLength, Min } from 'class-validator';
import type { CheckoutRequest, OrderStatus, UpdateOrderStatusRequest } from '@eticaret/shared-types';

const STATUSES = ['PENDING_PAYMENT', 'PAID', 'PREPARING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'] as const;
const URL_OPTS = { require_tld: false, protocols: ['http', 'https', 'myapp'], require_protocol: true };

export class CheckoutDto implements CheckoutRequest {
  @IsUUID() addressId: string;
  @IsOptional() @IsUrl(URL_OPTS) successUrl?: string;
  @IsOptional() @IsUrl(URL_OPTS) cancelUrl?: string;
}

export class UpdateOrderStatusDto implements UpdateOrderStatusRequest {
  @IsIn(STATUSES) status: OrderStatus;
  @IsOptional() @IsString() @MaxLength(100) trackingNumber?: string;
}

export class OrderListQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  @IsOptional() @IsIn(STATUSES) status?: OrderStatus;
}
