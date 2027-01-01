import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrdersService } from './orders.service';
import { CustomerJwtGuard } from '../common/guards/customer-jwt.guard';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { CurrentAdmin, CurrentUser } from '../common/decorators/current-user.decorator';

class OrderItemInputDto {
  @IsString()
  variantId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

class ShippingAddressDto {
  @IsString()
  fullName!: string;

  @IsString()
  phone!: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsString()
  line1!: string;

  @IsOptional()
  @IsString()
  line2?: string;

  @IsString()
  city!: string;

  @IsString()
  state!: string;

  @IsString()
  postalCode!: string;

  @IsOptional()
  @IsString()
  country?: string;
}

class CreateOrderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];

  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsString()
  couponCode?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  idempotencyKey?: string;
}

class TrackOrderDto {
  @IsString()
  orderNumber!: string;

  @IsString()
  contact!: string;
}

class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @IsOptional()
  @IsString()
  courierName?: string;

  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @IsOptional()
  @IsString()
  trackingUrl?: string;
}

@ApiTags('Orders')
@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('orders/track')
  async trackPublic(@Body() dto: TrackOrderDto) {
    return {
      success: true,
      data: await this.ordersService.trackOrderPublic(dto.orderNumber, dto.contact),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('orders')
  async createOrder(
    @CurrentUser('id') userId: string,
    @Headers('x-idempotency-key') headerKey: string | undefined,
    @Body() dto: CreateOrderDto,
  ) {
    const idempotencyKey =
      headerKey || dto.idempotencyKey || `${userId}-${Date.now()}-${Math.random()}`;
    return {
      success: true,
      data: await this.ordersService.createOrder(userId, {
        ...dto,
        idempotencyKey,
      }),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Get('orders')
  async listCustomerOrders(@CurrentUser('id') userId: string) {
    return {
      success: true,
      data: await this.ordersService.listCustomerOrders(userId),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Get('orders/:orderNumber')
  async getCustomerOrder(
    @CurrentUser('id') userId: string,
    @Param('orderNumber') orderNumber: string,
  ) {
    return {
      success: true,
      data: await this.ordersService.getCustomerOrder(userId, orderNumber),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('orders/:id/cancel')
  async cancelOrder(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return {
      success: true,
      data: await this.ordersService.cancelCustomerOrder(userId, id),
    };
  }

  // --- ADMIN ORDER ROUTES ---

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/orders')
  async adminList(
    @Query('status') status?: OrderStatus,
    @Query('paymentStatus') paymentStatus?: PaymentStatus,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return {
      success: true,
      data: await this.ordersService.adminListOrders({
        status,
        paymentStatus,
        search,
        page,
        limit,
      }),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Patch('admin/orders/:id/status')
  async adminUpdateStatus(
    @Param('id') orderId: string,
    @CurrentAdmin('id') adminId: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return {
      success: true,
      data: await this.ordersService.adminUpdateOrderStatus(orderId, adminId, dto),
    };
  }
}
