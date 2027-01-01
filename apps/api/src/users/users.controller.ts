import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';
import { UsersService } from './users.service';
import { CustomerJwtGuard } from '../common/guards/customer-jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

class UpdateProfileDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

class ChangePasswordDto {
  @IsString()
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}

class AddressDto {
  @IsOptional()
  @IsString()
  label?: string;

  @IsString()
  fullName!: string;

  @IsString()
  phone!: string;

  @IsString()
  line1!: string;

  @IsOptional()
  @IsString()
  line2?: string;

  @IsString()
  city!: string;

  @IsString()
  state!: string;

  @IsString()
  postalCode!: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

@ApiTags('Customer Profile & Addresses')
@ApiBearerAuth('customer-jwt')
@UseGuards(CustomerJwtGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getProfile(@CurrentUser('id') userId: string) {
    return { success: true, data: await this.usersService.getProfile(userId) };
  }

  @Patch('me')
  async updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return {
      success: true,
      data: await this.usersService.updateProfile(userId, dto),
    };
  }

  @Post('me/password')
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return {
      success: true,
      data: await this.usersService.changePassword(
        userId,
        dto.currentPassword,
        dto.newPassword,
      ),
    };
  }

  @Get('addresses')
  async listAddresses(@CurrentUser('id') userId: string) {
    return {
      success: true,
      data: await this.usersService.listAddresses(userId),
    };
  }

  @Post('addresses')
  async createAddress(
    @CurrentUser('id') userId: string,
    @Body() dto: AddressDto,
  ) {
    return {
      success: true,
      data: await this.usersService.createAddress(userId, dto),
    };
  }

  @Put('addresses/:id')
  async updateAddress(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: Partial<AddressDto>,
  ) {
    return {
      success: true,
      data: await this.usersService.updateAddress(userId, id, dto),
    };
  }

  @Delete('addresses/:id')
  async deleteAddress(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return {
      success: true,
      data: await this.usersService.deleteAddress(userId, id),
    };
  }
}
