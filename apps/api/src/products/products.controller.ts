import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Gender } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ProductsService } from './products.service';
import {
  CustomerJwtGuard,
  OptionalCustomerJwtGuard,
} from '../common/guards/customer-jwt.guard';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { CurrentAdmin, CurrentUser } from '../common/decorators/current-user.decorator';

class VariantInputDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  size!: string;

  @IsString()
  color!: string;

  @IsOptional()
  @IsString()
  colorHex?: string;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsInt()
  @Min(0)
  stockQuantity!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  lowStockThreshold?: number;

  @IsOptional()
  @IsInt()
  priceOverridePaise?: number;
}

class CreateProductDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsString()
  sku!: string;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  fabricCare?: string;

  @IsOptional()
  sizeGuideJson?: unknown;

  @IsInt()
  @Min(100)
  originalPricePaise!: number;

  @IsInt()
  @Min(100)
  sellingPricePaise!: number;

  @IsArray()
  @IsString({ each: true })
  images!: string[];

  @IsString()
  categoryId!: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @IsOptional()
  @IsBoolean()
  isNewArrival?: boolean;

  @IsOptional()
  @IsBoolean()
  isTrending?: boolean;

  @IsOptional()
  @IsBoolean()
  isBestSeller?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantInputDto)
  variants!: VariantInputDto[];
}

class CreateReviewDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsString()
  comment!: string;
}

@ApiTags('Products & Catalog')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('products/home')
  async homepage() {
    return {
      success: true,
      data: await this.productsService.getHomepagePayload(),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Get('products/me/recently-viewed')
  async recentlyViewed(@CurrentUser('id') userId: string) {
    return {
      success: true,
      data: await this.productsService.getRecentlyViewed(userId),
    };
  }

  @Get('products')
  async findAll(
    @Query('search') search?: string,
    @Query('categorySlug') categorySlug?: string,
    @Query('gender') gender?: Gender,
    @Query('size') size?: string,
    @Query('color') color?: string,
    @Query('minPricePaise') minPricePaise?: number,
    @Query('maxPricePaise') maxPricePaise?: number,
    @Query('isNewArrival') isNewArrival?: string,
    @Query('isTrending') isTrending?: string,
    @Query('isBestSeller') isBestSeller?: string,
    @Query('isFeatured') isFeatured?: string,
    @Query('sort') sort?: 'newest' | 'price_asc' | 'price_desc' | 'best_selling' | 'discount',
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return {
      success: true,
      data: await this.productsService.findAll({
        search,
        categorySlug,
        gender,
        size,
        color,
        minPricePaise,
        maxPricePaise,
        isNewArrival: isNewArrival === 'true' ? true : undefined,
        isTrending: isTrending === 'true' ? true : undefined,
        isBestSeller: isBestSeller === 'true' ? true : undefined,
        isFeatured: isFeatured === 'true' ? true : undefined,
        sort,
        page,
        limit,
      }),
    };
  }

  @UseGuards(OptionalCustomerJwtGuard)
  @Get('products/:slug')
  async findBySlug(
    @Param('slug') slug: string,
    @CurrentUser('id') userId?: string,
  ) {
    return {
      success: true,
      data: await this.productsService.findBySlug(slug, userId),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('products/:id/reviews')
  async addReview(
    @Param('id') productId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return {
      success: true,
      data: await this.productsService.addReview(productId, userId, dto),
    };
  }

  // --- ADMIN CATALOG ENDPOINTS ---

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/products')
  async adminList(
    @Query('search') search?: string,
    @Query('gender') gender?: Gender,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return {
      success: true,
      data: await this.productsService.findAll(
        { search, gender, page, limit: limit || 50 },
        true,
      ),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Post('admin/products')
  async adminCreate(
    @CurrentAdmin('id') adminId: string,
    @Body() dto: CreateProductDto,
  ) {
    return {
      success: true,
      data: await this.productsService.adminCreateProduct(adminId, dto),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Put('admin/products/:id')
  async adminUpdate(
    @Param('id') id: string,
    @CurrentAdmin('id') adminId: string,
    @Body() dto: Partial<CreateProductDto>,
  ) {
    return {
      success: true,
      data: await this.productsService.adminUpdateProduct(id, adminId, dto),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Delete('admin/products/:id')
  async adminDelete(@Param('id') id: string) {
    return {
      success: true,
      data: await this.productsService.adminDeleteProduct(id),
    };
  }
}
