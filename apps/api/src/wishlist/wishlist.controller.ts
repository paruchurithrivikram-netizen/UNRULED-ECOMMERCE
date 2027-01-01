import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { WishlistService } from './wishlist.service';
import { CustomerJwtGuard } from '../common/guards/customer-jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class ToggleWishlistDto {
  @IsString()
  productId!: string;
}

@ApiTags('Wishlist')
@ApiBearerAuth('customer-jwt')
@UseGuards(CustomerJwtGuard)
@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  async list(@CurrentUser('id') userId: string) {
    return { success: true, data: await this.wishlistService.list(userId) };
  }

  @Post('toggle')
  async toggle(
    @CurrentUser('id') userId: string,
    @Body() dto: ToggleWishlistDto,
  ) {
    return {
      success: true,
      data: await this.wishlistService.toggle(userId, dto.productId),
    };
  }
}
