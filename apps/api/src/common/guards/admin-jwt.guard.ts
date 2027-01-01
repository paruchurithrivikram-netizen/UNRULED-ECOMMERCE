import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  role: string;
  tokenType: 'admin';
}

@Injectable()
export class AdminJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { admin?: any }>();
    const token = this.extractToken(req);
    if (!token) {
      throw new UnauthorizedException('Admin authentication required');
    }

    const secret =
      process.env.JWT_ADMIN_SECRET || 'unruled-dev-admin-secret-strictly-separate';

    try {
      const payload = await this.jwtService.verifyAsync<AdminJwtPayload>(token, {
        secret,
      });

      if (payload.tokenType !== 'admin') {
        throw new ForbiddenException('Customer tokens cannot access admin endpoints');
      }

      const admin = await this.prisma.admin.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
        },
      });

      if (!admin || !admin.isActive) {
        throw new UnauthorizedException('Admin account disabled or not found');
      }

      req.admin = admin;
      return true;
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      throw new UnauthorizedException('Invalid or expired admin session');
    }
  }

  private extractToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7).trim();
    }
    if (req.cookies?.unruled_admin_token) {
      return String(req.cookies.unruled_admin_token);
    }
    return null;
  }
}
