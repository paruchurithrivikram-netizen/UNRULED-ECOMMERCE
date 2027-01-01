import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, IsUrl } from 'class-validator';
import { OrderStatus } from '@prisma/client';
import { N8nService } from './n8n.service';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';

class InboundTrackingDto {
  @IsString()
  orderNumber!: string;

  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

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

class UpsertN8nEndpointDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  name!: string;

  @IsUrl({ require_tld: false })
  targetUrl!: string;

  @IsArray()
  @IsString({ each: true })
  events!: string[];

  @IsOptional()
  @IsString()
  secretHeader?: string;

  @IsBoolean()
  isActive!: boolean;
}

@ApiTags('n8n Automation')
@Controller()
export class N8nController {
  constructor(private readonly n8nService: N8nService) {}

  @Post('n8n/inbound/order-tracking')
  async inboundOrderTracking(
    @Headers('x-n8n-api-key') apiKey: string | undefined,
    @Headers('x-n8n-signature') signature: string | undefined,
    @Req() req: RawBodyRequest<Request>,
    @Body() dto: InboundTrackingDto,
  ) {
    this.n8nService.verifyInboundAuth(apiKey, signature, req.rawBody);
    const updated = await this.n8nService.handleInboundOrderTracking(dto);
    return { success: true, data: updated };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/n8n/endpoints')
  async listEndpoints() {
    return { success: true, data: await this.n8nService.listEndpoints() };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Post('admin/n8n/endpoints')
  async createEndpoint(@Body() dto: UpsertN8nEndpointDto) {
    return { success: true, data: await this.n8nService.upsertEndpoint(dto) };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Put('admin/n8n/endpoints/:id')
  async updateEndpoint(
    @Param('id') id: string,
    @Body() dto: UpsertN8nEndpointDto,
  ) {
    return {
      success: true,
      data: await this.n8nService.upsertEndpoint({ ...dto, id }),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Delete('admin/n8n/endpoints/:id')
  async deleteEndpoint(@Param('id') id: string) {
    await this.n8nService.deleteEndpoint(id);
    return { success: true };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/n8n/deliveries')
  async listDeliveries() {
    return { success: true, data: await this.n8nService.listDeliveries() };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Post('admin/n8n/test')
  async testWebhook(@Body() body: { event?: string }) {
    return {
      success: true,
      data: await this.n8nService.triggerTestEvent(body?.event || 'order.created'),
    };
  }
}
