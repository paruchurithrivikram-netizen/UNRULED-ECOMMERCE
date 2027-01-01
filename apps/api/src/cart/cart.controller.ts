import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsInt, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CartService } from './cart.service';
import { CustomerJwtGuard } from '../common/guards/customer-jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class CartItemDto {
  @IsString()
  variantId!: string;

  @IsInt()
  @Min(1)
  quantity!: number;
}

class UpdateCartQtyDto {
  @IsInt()
  @Min(0)
  quantity!: number;
}

class MergeCartDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CartItemDto)
  items!: CartItemDto[];
}

@ApiTags('Shopping Cart')
@ApiBearerAuth('customer-jwt')
@UseGuards(CustomerJwtGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@CurrentUser('id') userId: string) {
    return { success: true, data: await this.cartService.getCart(userId) };
  }

  @Post('items')
  async addItem(@CurrentUser('id') userId: string, @Body() dto: CartItemDto) {
    return {
      success: true,
      data: await this.cartService.addItem(userId, dto.variantId, dto.quantity),
    };
  }

  @Patch('items/:variantId')
  async updateQty(
    @CurrentUser('id') userId: string,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateCartQtyDto,
  ) {
    return {
      success: true,
      data: await this.cartService.updateItemQty(userId, variantId, dto.quantity),
    };
  }

  @Delete('items/:variantId')
  async removeItem(
    @CurrentUser('id') userId: string,
    @Param('variantId') variantId: string,
  ) {
    return {
      success: true,
      data: await this.cartService.removeItem(userId, variantId),
    };
  }

  @Post('merge')
  async mergeCart(@CurrentUser('id') userId: string, @Body() dto: MergeCartDto) {
    return {
      success: true,
      data: await this.cartService.mergeGuestCart(userId, dto.items),
    };
  }

  @Delete()
  async clearCart(@CurrentUser('id') userId: string) {
    return { success: true, data: await this.cartService.clearCart(userId) };
  }
}
