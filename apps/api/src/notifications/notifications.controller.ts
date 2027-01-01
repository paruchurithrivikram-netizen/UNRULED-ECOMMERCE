import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';
import { NotificationsService } from './notifications.service';
import {
  CustomerJwtGuard,
  OptionalCustomerJwtGuard,
} from '../common/guards/customer-jwt.guard';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class ContactDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsString()
  subject!: string;

  @IsString()
  message!: string;
}

@ApiTags('Notifications & Support')
@Controller()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @UseGuards(OptionalCustomerJwtGuard)
  @Get('notifications')
  async list(@CurrentUser('id') userId?: string) {
    return {
      success: true,
      data: await this.notificationsService.listForUser(userId),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('notifications/:id/read')
  async markRead(
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
  ) {
    return {
      success: true,
      data: await this.notificationsService.markRead(id, userId),
    };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Post('notifications/read-all')
  async markAllRead(@CurrentUser('id') userId: string) {
    return {
      success: true,
      data: await this.notificationsService.markAllRead(userId),
    };
  }

  @Post('contact')
  async contact(@Body() dto: ContactDto) {
    return {
      success: true,
      data: await this.notificationsService.submitContact(dto),
    };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/inquiries')
  async listInquiries() {
    return {
      success: true,
      data: await this.notificationsService.listInquiries(),
    };
  }
}
