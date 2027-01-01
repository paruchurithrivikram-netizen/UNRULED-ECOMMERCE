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
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { CategoriesService } from './categories.service';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';

class CreateCategoryDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

@ApiTags('Categories')
@Controller()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get('categories')
  async findAll(@Query('gender') gender?: Gender) {
    return {
      success: true,
      data: await this.categoriesService.findAll(gender, false),
    };
  }

  @Get('categories/:slug')
  async findBySlug(@Param('slug') slug: string) {
    return {
      success: true,
      data: await this.categoriesService.findBySlug(slug),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/categories')
  async adminList(@Query('gender') gender?: Gender) {
    return {
      success: true,
      data: await this.categoriesService.findAll(gender, true),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Post('admin/categories')
  async create(@Body() dto: CreateCategoryDto) {
    return {
      success: true,
      data: await this.categoriesService.create(dto),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Put('admin/categories/:id')
  async update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateCategoryDto>,
  ) {
    return {
      success: true,
      data: await this.categoriesService.update(id, dto),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Delete('admin/categories/:id')
  async remove(@Param('id') id: string) {
    return {
      success: true,
      data: await this.categoriesService.remove(id),
    };
  }
}
