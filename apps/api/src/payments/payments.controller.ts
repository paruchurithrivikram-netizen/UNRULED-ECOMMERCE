import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { CustomerJwtGuard } from '../common/guards/customer-jwt.guard';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { CurrentAdmin, CurrentUser } from '../common/decorators/current-user.decorator';

class CreateRazorpayOrderDto {
  @IsString()
  orderId!: string;
}

class VerifyRazorpayDto {
  @IsString()
  orderId!: string;

  @IsString()
  razorpayOrderId!: string;

  @IsString()
  razorpayPaymentId!: string;

  @IsString()
  razorpaySignature!: string;
}

class RefundDto {
  @IsOptional()
  @IsInt()
  @Min(100)
  amountPaise?: number;

  @IsOptional()
  @IsString()
  reason?: string;
}

@ApiTags('Razorpay Payments')
@Controller()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('payments/razorpay/create-order')
  async createRazorpayOrder(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateRazorpayOrderDto,
  ) {
    return {
      success: true,
      data: await this.paymentsService.createRazorpayOrder(userId, dto.orderId),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('payments/razorpay/verify')
  @HttpCode(HttpStatus.OK)
  async verifyRazorpayPayment(
    @CurrentUser('id') userId: string,
    @Body() dto: VerifyRazorpayDto,
  ) {
    return {
      success: true,
      data: await this.paymentsService.verifyRazorpayPayment(userId, dto),
    };
  }

  @Post('payments/razorpay/webhook')
  @HttpCode(HttpStatus.OK)
  async webhook(
    @Headers('x-razorpay-signature') signature: string,
    @Req() req: RawBodyRequest<Request>,
  ) {
    if (!req.rawBody) {
      throw new BadRequestException('Raw request body required for webhook verification');
    }
    return this.paymentsService.handleWebhook(req.rawBody, signature);
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Post('admin/orders/:id/refund')
  async refundOrder(
    @Param('id') orderId: string,
    @CurrentAdmin('id') adminId: string,
    @Body() dto: RefundDto,
  ) {
    return {
      success: true,
      data: await this.paymentsService.adminIssueRefund(
        orderId,
        adminId,
        dto.amountPaise,
        dto.reason,
      ),
    };
  }
}
