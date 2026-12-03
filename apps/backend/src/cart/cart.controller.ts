import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import type { CartDto } from '@eticaret/shared-types';
import { CartOwner, Public } from '../common/decorators';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@Public()
@UseGuards(OptionalJwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  get(@CartOwner() key: string): Promise<CartDto> {
    return this.cart.get(key);
  }

  @Post('items')
  add(@CartOwner() key: string, @Body() dto: AddCartItemDto): Promise<CartDto> {
    return this.cart.add(key, dto.variantId, dto.quantity);
  }

  @Patch('items/:variantId')
  update(@CartOwner() key: string, @Param('variantId', ParseUUIDPipe) variantId: string, @Body() dto: UpdateCartItemDto): Promise<CartDto> {
    return this.cart.setQuantity(key, variantId, dto.quantity);
  }

  @Delete('items/:variantId')
  remove(@CartOwner() key: string, @Param('variantId', ParseUUIDPipe) variantId: string): Promise<CartDto> {
    return this.cart.remove(key, variantId);
  }
}
