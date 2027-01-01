import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { AuthService } from './auth.service';
import {
  AdminLoginDto,
  CustomerLoginDto,
  GoogleAuthDto,
  RegisterDto,
  RequestOtpDto,
  VerifyOtpDto,
} from './dto/auth.dto';
import { CustomerJwtGuard } from '../common/guards/customer-jwt.guard';
import { AdminJwtGuard } from '../common/guards/admin-jwt.guard';
import { CurrentAdmin, CurrentUser } from '../common/decorators/current-user.decorator';

const isProd = process.env.NODE_ENV === 'production';

@ApiTags('Authentication')
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setCustomerCookie(res: Response, token: string) {
    res.cookie('unruled_customer_token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  private setAdminCookie(res: Response, token: string) {
    res.cookie('unruled_admin_token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 12 * 60 * 60 * 1000,
      path: '/',
    });
  }

  @Post('auth/register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.registerCustomer(dto);
    this.setCustomerCookie(res, result.token);
    return { success: true, data: result };
  }

  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: CustomerLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginCustomer(dto);
    this.setCustomerCookie(res, result.token);
    return { success: true, data: result };
  }

  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('auth/otp/request')
  @HttpCode(HttpStatus.OK)
  async requestOtp(@Body() dto: RequestOtpDto) {
    return { success: true, data: await this.authService.requestOtp(dto) };
  }

  @Post('auth/otp/verify')
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.verifyOtp(dto);
    this.setCustomerCookie(res, result.token);
    return { success: true, data: result };
  }

  @Post('auth/google')
  @HttpCode(HttpStatus.OK)
  async googleLogin(
    @Body() dto: GoogleAuthDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginWithGoogle(dto);
    this.setCustomerCookie(res, result.token);
    return { success: true, data: result };
  }

  @Post('auth/logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('unruled_customer_token', { path: '/' });
    return { success: true };
  }

  @ApiBearerAuth('customer-jwt')
  @UseGuards(CustomerJwtGuard)
  @Get('auth/me')
  me(@CurrentUser() user: unknown) {
    return { success: true, data: user };
  }

  // --- STRICTLY SEPARATE ADMIN AUTHENTICATION ---

  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('admin/auth/login')
  @HttpCode(HttpStatus.OK)
  async adminLogin(
    @Body() dto: AdminLoginDto,
    @Ip() ip: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.loginAdmin(dto, ip);
    this.setAdminCookie(res, result.token);
    return { success: true, data: result };
  }

  @Post('admin/auth/logout')
  @HttpCode(HttpStatus.OK)
  adminLogout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('unruled_admin_token', { path: '/' });
    return { success: true };
  }

  @ApiBearerAuth('admin-jwt')
  @UseGuards(AdminJwtGuard)
  @Get('admin/auth/me')
  adminMe(@CurrentAdmin() admin: unknown) {
    return { success: true, data: admin };
  }
}
