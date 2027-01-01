import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DiscountType } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { CouponsService } from './coupons.service';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';

class ValidateCouponDto {
  @IsString()
  code!: string;

  @IsInt()
  @Min(0)
  subtotalPaise!: number;
}

class CreateCouponDto {
  @IsString()
  code!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(DiscountType)
  discountType!: DiscountType;

  @IsInt()
  @Min(1)
  discountValue!: number;

  @IsOptional()
  @IsInt()
  minOrderPaise?: number;

  @IsOptional()
  @IsInt()
  maxDiscountPaise?: number;

  @IsOptional()
  @IsInt()
  usageLimit?: number;

  @IsOptional()
  @IsString()
  expiresAt?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

@ApiTags('Coupons')
@Controller()
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Post('coupons/validate')
  async validate(@Body() dto: ValidateCouponDto) {
    return {
      success: true,
      data: await this.couponsService.validateCoupon(dto.code, dto.subtotalPaise),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/coupons')
  async list() {
    return { success: true, data: await this.couponsService.listAll() };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Post('admin/coupons')
  async create(@Body() dto: CreateCouponDto) {
    return { success: true, data: await this.couponsService.create(dto) };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Put('admin/coupons/:id')
  async update(
    @Param('id') id: string,
    @Body() dto: { isActive?: boolean; description?: string; discountValue?: number },
  ) {
    return { success: true, data: await this.couponsService.update(id, dto) };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Delete('admin/coupons/:id')
  async delete(@Param('id') id: string) {
    return { success: true, data: await this.couponsService.delete(id) };
  }
}
