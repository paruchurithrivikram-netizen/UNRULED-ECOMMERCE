import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

export interface CustomerJwtPayload {
  sub: string;
  email?: string;
  phone?: string;
  tokenType: 'customer';
}

@Injectable()
export class CustomerJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: any }>();
    const token = this.extractToken(req);
    if (!token) {
      throw new UnauthorizedException('Customer authentication required');
    }

    const secret =
      process.env.JWT_CUSTOMER_SECRET || 'unruled-dev-customer-secret-change-me';

    try {
      const payload = await this.jwtService.verifyAsync<CustomerJwtPayload>(token, {
        secret,
      });

      if (payload.tokenType !== 'customer') {
        throw new UnauthorizedException('Invalid customer token type');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          phone: true,
          fullName: true,
          avatarUrl: true,
          isActive: true,
        },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Account inactive or not found');
      }

      req.user = user;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired session');
    }
  }

  private extractToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    if (req.cookies?.unruled_customer_token) {
      return String(req.cookies.unruled_customer_token);
    }
    return null;
  }
}

@Injectable()
export class OptionalCustomerJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: any }>();
    const authHeader = req.headers.authorization;
    const cookieToken = req.cookies?.unruled_customer_token;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : cookieToken;

    if (!token) return true;

    const secret =
      process.env.JWT_CUSTOMER_SECRET || 'unruled-dev-customer-secret-change-me';

    try {
      const payload = await this.jwtService.verifyAsync<CustomerJwtPayload>(token, {
        secret,
      });
      if (payload.tokenType === 'customer') {
        const user = await this.prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, email: true, phone: true, fullName: true, isActive: true },
        });
        if (user?.isActive) {
          req.user = user;
        }
      }
    } catch {
      // Optional guard continues unauthenticated if invalid
    }
    return true;
  }
}
