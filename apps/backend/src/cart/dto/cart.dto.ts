import { Type } from 'class-transformer';
import { IsInt, IsUUID, Max, Min } from 'class-validator';
import type { AddCartItemRequest, UpdateCartItemRequest } from '@eticaret/shared-types';

export class AddCartItemDto implements AddCartItemRequest {
  @IsUUID() variantId: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(99) quantity: number;
}
export class UpdateCartItemDto implements UpdateCartItemRequest {
  @Type(() => Number) @IsInt() @Min(1) @Max(99) quantity: number;
}
