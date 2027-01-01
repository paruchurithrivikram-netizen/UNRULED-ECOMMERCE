import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AdminJwtGuard } from './admin-jwt.guard';
import { CustomerJwtGuard } from './customer-jwt.guard';

describe('Strict Customer vs Admin JWT Isolation', () => {
  const jwtService = new JwtService({});

  it('AdminJwtGuard rejects a valid customer JWT token', async () => {
    const customerSecret = 'unruled-dev-customer-secret-change-me';
    const adminSecret = 'unruled-dev-admin-secret-strictly-separate';
    process.env.JWT_CUSTOMER_SECRET = customerSecret;
    process.env.JWT_ADMIN_SECRET = adminSecret;

    const customerToken = jwtService.sign(
      { sub: 'user_1', email: 'c@test.com', tokenType: 'customer' },
      { secret: customerSecret },
    );

    const mockPrisma: any = {
      admin: { findUnique: jest.fn() },
    };

    const guard = new AdminJwtGuard(jwtService, mockPrisma);
    const ctx: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: `Bearer ${customerToken}` },
          cookies: {},
        }),
      }),
    };

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
    expect(mockPrisma.admin.findUnique).not.toHaveBeenCalled();
  });

  it('AdminJwtGuard rejects a token signed with wrong tokenType even if signed with admin secret', async () => {
    const adminSecret = 'unruled-dev-admin-secret-strictly-separate';
    process.env.JWT_ADMIN_SECRET = adminSecret;

    const spoofedToken = jwtService.sign(
      { sub: 'user_1', email: 'c@test.com', tokenType: 'customer' },
      { secret: adminSecret },
    );

    const mockPrisma: any = { admin: { findUnique: jest.fn() } };
    const guard = new AdminJwtGuard(jwtService, mockPrisma);
    const ctx: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: `Bearer ${spoofedToken}` },
          cookies: {},
        }),
      }),
    };

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('CustomerJwtGuard rejects admin tokens', async () => {
    const customerSecret = 'unruled-dev-customer-secret-change-me';
    const adminSecret = 'unruled-dev-admin-secret-strictly-separate';
    process.env.JWT_CUSTOMER_SECRET = customerSecret;
    process.env.JWT_ADMIN_SECRET = adminSecret;

    const adminToken = jwtService.sign(
      { sub: 'admin_1', email: 'admin@unruled.store', role: 'SUPER_ADMIN', tokenType: 'admin' },
      { secret: adminSecret },
    );

    const mockPrisma: any = { user: { findUnique: jest.fn() } };
    const guard = new CustomerJwtGuard(jwtService, mockPrisma);
    const ctx: any = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: `Bearer ${adminToken}` },
          cookies: {},
        }),
      }),
    };

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });
});
