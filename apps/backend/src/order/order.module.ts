import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module';
import { PaymentModule } from '../payment/payment.module';
import { AdminOrderController, OrderController, PaymentController } from './order.controller';
import { OrderService } from './order.service';

@Module({
  imports: [CartModule, PaymentModule],
  controllers: [OrderController, AdminOrderController, PaymentController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
