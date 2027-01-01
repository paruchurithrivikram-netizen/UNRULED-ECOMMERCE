import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomInt } from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { ActorType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../common/services/audit.module';
import {
  AdminLoginDto,
  CustomerLoginDto,
  GoogleAuthDto,
  RegisterDto,
  RequestOtpDto,
  VerifyOtpDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  private readonly googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID || undefined,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly redis: RedisService,
    private readonly queueService: QueueService,
    private readonly auditService: AuditService,
  ) {}

  private signCustomerToken(user: {
    id: string;
    email: string | null;
    phone: string | null;
  }): string {
    const secret =
      process.env.JWT_CUSTOMER_SECRET || 'unruled-dev-customer-secret-change-me';
    return this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        phone: user.phone,
        tokenType: 'customer',
      },
      {
        secret,
        expiresIn: (process.env.JWT_CUSTOMER_EXPIRES_IN || '7d') as any,
      },
    );
  }

  private signAdminToken(admin: {
    id: string;
    email: string;
    role: string;
  }): string {
    const secret =
      process.env.JWT_ADMIN_SECRET || 'unruled-dev-admin-secret-strictly-separate';
    return this.jwtService.sign(
      {
        sub: admin.id,
        email: admin.email,
        role: admin.role,
        tokenType: 'admin',
      },
      {
        secret,
        expiresIn: (process.env.JWT_ADMIN_EXPIRES_IN || '12h') as any,
      },
    );
  }

  async registerCustomer(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existingEmail = await this.prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      throw new ConflictException('An account with this email already exists');
    }

    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (existingPhone) {
        throw new ConflictException('An account with this phone already exists');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email,
        phone: dto.phone ?? null,
        passwordHash,
        fullName: dto.fullName.trim(),
        lastLoginAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    const token = this.signCustomerToken(user);

    await this.queueService.enqueueNotification({
      userId: user.id,
      email: user.email ?? undefined,
      title: 'Welcome to UNRULED — NO RULES. NO LIMITS.',
      message: 'Your account is active. Enjoy 15% off Drop 01 with code UNRULED15.',
      type: 'PROMO',
      linkUrl: '/shop',
    });

    await this.queueService.enqueueN8nEvent('customer.registered', {
      userId: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
    });

    return { user, token };
  }

  async loginCustomer(dto: CustomerLoginDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = this.signCustomerToken(user);
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
  }

  async requestOtp(dto: RequestOtpDto) {
    const phone = dto.phone.trim();
    const rateKey = `otp:rate:${phone}`;
    const attempts = await this.redis.incrWithTtl(rateKey, 600);
    if (attempts > 5) {
      throw new BadRequestException(
        'Too many OTP requests. Please wait 10 minutes before retrying.',
      );
    }

    const otp = String(randomInt(100000, 999999));
    const otpHash = createHash('sha256')
      .update(`${phone}:${otp}:${process.env.JWT_CUSTOMER_SECRET || 'otp'}`)
      .digest('hex');

    await this.redis.setJson(
      `otp:code:${phone}`,
      { otpHash, verifyAttempts: 0 },
      300,
    );

    if (process.env.SMS_WEBHOOK_URL) {
      await fetch(process.env.SMS_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          message: `Your UNRULED verification OTP is ${otp}. Valid for 5 minutes.`,
        }),
      }).catch((e) => console.warn('SMS provider error:', e));
    } else if (process.env.NODE_ENV !== 'production') {
      console.log(`[UNRULED DEV OTP] Phone: ${phone} -> OTP: ${otp}`);
    }

    return {
      sent: true,
      expiresInSeconds: 300,
      ...(process.env.NODE_ENV !== 'production' && !process.env.SMS_WEBHOOK_URL
        ? { devNotice: 'SMS provider not configured in dev mode; OTP logged on server' }
        : {}),
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const phone = dto.phone.trim();
    const record = await this.redis.getJson<{
      otpHash: string;
      verifyAttempts: number;
    }>(`otp:code:${phone}`);

    if (!record) {
      throw new BadRequestException('OTP expired or not requested');
    }

    if (record.verifyAttempts >= 5) {
      await this.redis.del(`otp:code:${phone}`);
      throw new UnauthorizedException('Maximum OTP attempts exceeded');
    }

    const expectedHash = createHash('sha256')
      .update(`${phone}:${dto.otp}:${process.env.JWT_CUSTOMER_SECRET || 'otp'}`)
      .digest('hex');

    if (expectedHash !== record.otpHash) {
      await this.redis.setJson(
        `otp:code:${phone}`,
        { ...record, verifyAttempts: record.verifyAttempts + 1 },
        300,
      );
      throw new UnauthorizedException('Invalid OTP code');
    }

    await this.redis.del(`otp:code:${phone}`);

    let user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user) {
      user = await this.prisma.user.create({
        data: {
          phone,
          fullName: dto.fullName?.trim() || 'UNRULED Member',
          phoneVerified: true,
          lastLoginAt: new Date(),
        },
      });
      await this.queueService.enqueueN8nEvent('customer.registered', {
        userId: user.id,
        phone: user.phone,
        fullName: user.fullName,
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { phoneVerified: true, lastLoginAt: new Date() },
      });
    }

    const token = this.signCustomerToken(user);
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
  }

  async loginWithGoogle(dto: GoogleAuthDto) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new BadRequestException(
        'Google OAuth is not configured on this server (missing GOOGLE_CLIENT_ID)',
      );
    }

    const ticket = await this.googleClient.verifyIdToken({
      idToken: dto.idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new UnauthorizedException('Invalid Google ID token');
    }

    const email = payload.email.toLowerCase();
    let user = await this.prisma.user.findFirst({
      where: { OR: [{ googleId: payload.sub }, { email }] },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email,
          googleId: payload.sub,
          fullName: payload.name || email.split('@')[0],
          avatarUrl: payload.picture ?? null,
          emailVerified: Boolean(payload.email_verified),
          lastLoginAt: new Date(),
        },
      });
      await this.queueService.enqueueN8nEvent('customer.registered', {
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        provider: 'google',
      });
    } else {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: payload.sub,
          avatarUrl: user.avatarUrl || payload.picture || null,
          emailVerified: true,
          lastLoginAt: new Date(),
        },
      });
    }

    const token = this.signCustomerToken(user);
    return {
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
  }

  async loginAdmin(dto: AdminLoginDto, ipAddress?: string) {
    const email = dto.email.toLowerCase().trim();
    const admin = await this.prisma.admin.findUnique({ where: { email } });
    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Invalid admin credentials');
    }

    const valid = await bcrypt.compare(dto.password, admin.passwordHash);
    if (!valid) {
      await this.auditService.log({
        actorType: ActorType.ADMIN,
        actorId: admin.id,
        action: 'ADMIN_LOGIN_FAILED',
        resource: 'Admin',
        resourceId: admin.id,
        ipAddress,
      });
      throw new UnauthorizedException('Invalid admin credentials');
    }

    await this.prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    await this.auditService.log({
      actorType: ActorType.ADMIN,
      actorId: admin.id,
      action: 'ADMIN_LOGIN_SUCCESS',
      resource: 'Admin',
      resourceId: admin.id,
      ipAddress,
    });

    const token = this.signAdminToken(admin);
    return {
      admin: {
        id: admin.id,
        email: admin.email,
        fullName: admin.fullName,
        role: admin.role,
      },
      token,
    };
  }
}
