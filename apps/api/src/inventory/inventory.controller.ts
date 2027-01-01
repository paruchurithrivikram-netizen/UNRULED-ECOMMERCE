import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdjustmentReason } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { InventoryService } from './inventory.service';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { CurrentAdmin } from '../common/decorators/current-user.decorator';

class AdjustStockDto {
  @IsInt()
  delta!: number;

  @IsEnum(AdjustmentReason)
  reason!: AdjustmentReason;

  @IsOptional()
  @IsString()
  note?: string;
}

@ApiTags('Admin Inventory')
@ApiBearerAuth('admin-jwt')
@UseGuards(AdminJwtGuard)
@Controller('admin/inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  async list(@Query('filter') filter?: 'all' | 'low' | 'out') {
    return {
      success: true,
      data: await this.inventoryService.listInventory(filter),
    };
  }

  @Get('adjustments')
  async adjustments() {
    return {
      success: true,
      data: await this.inventoryService.listAdjustments(),
    };
  }

  @Post(':id/adjust')
  async adjust(
    @Param('id') id: string,
    @CurrentAdmin('id') adminId: string,
    @Body() dto: AdjustStockDto,
  ) {
    return {
      success: true,
      data: await this.inventoryService.adjustStock(
        id,
        adminId,
        dto.delta,
        dto.reason,
        dto.note,
      ),
    };
  }
}
