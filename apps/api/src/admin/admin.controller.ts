import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BannerPlacement } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { Response } from 'express';
import { AdminService } from './admin.service';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';

class BannerDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsString()
  badgeText?: string;

  @IsOptional()
  @IsString()
  ctaText?: string;

  @IsOptional()
  @IsString()
  ctaLink?: string;

  @IsString()
  imageUrl!: string;

  @IsOptional()
  @IsString()
  bgGradient?: string;

  @IsOptional()
  @IsEnum(BannerPlacement)
  placement?: BannerPlacement;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class UpdateSectionDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

@ApiTags('Admin Analytics, Customers, Marketing & Reports')
@ApiBearerAuth('admin-jwt')
@UseGuards(AdminJwtGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  async overview() {
    return {
      success: true,
      data: await this.adminService.getDashboardOverview(),
    };
  }

  @Get('customers')
  async customers(@Query('search') search?: string) {
    return {
      success: true,
      data: await this.adminService.listCustomers(search),
    };
  }

  @Get('customers/:id')
  async customerDetail(@Param('id') id: string) {
    return {
      success: true,
      data: await this.adminService.getCustomerById(id),
    };
  }

  @Get('reports')
  async reports(
    @Query('period') period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly',
  ) {
    return {
      success: true,
      data: await this.adminService.getReports(period),
    };
  }

  @Get('reports/export')
  async exportReport(
    @Query('format') format: 'csv' | 'xlsx' = 'csv',
    @Query('type') type: 'sales' | 'products' | 'customers' = 'sales',
    @Query('period') period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly',
    @Res() res: Response,
  ) {
    const file = await this.adminService.exportReport(format, type, period);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  }

  @Get('banners')
  async banners() {
    return { success: true, data: await this.adminService.listBanners() };
  }

  @Post('banners')
  async createBanner(@Body() dto: BannerDto) {
    return { success: true, data: await this.adminService.createBanner(dto) };
  }

  @Put('banners/:id')
  async updateBanner(
    @Param('id') id: string,
    @Body() dto: Partial<BannerDto>,
  ) {
    return {
      success: true,
      data: await this.adminService.updateBanner(id, dto),
    };
  }

  @Delete('banners/:id')
  async deleteBanner(@Param('id') id: string) {
    return { success: true, data: await this.adminService.deleteBanner(id) };
  }

  @Get('sections')
  async listSections() {
    return { success: true, data: await this.adminService.listHomeSections() };
  }

  @Put('sections/:id')
  async updateSection(
    @Param('id') id: string,
    @Body() dto: UpdateSectionDto,
  ) {
    return {
      success: true,
      data: await this.adminService.updateHomeSection(id, dto),
    };
  }

  @Get('audit-logs')
  async auditLogs() {
    return { success: true, data: await this.adminService.listAuditLogs() };
  }
}
