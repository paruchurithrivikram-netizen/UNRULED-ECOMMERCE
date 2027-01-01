import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { HealthController } from '../src/health/health.controller';
import { AdminController } from '../src/admin/admin.controller';
import { AdminService } from '../src/admin/admin.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { RedisService } from '../src/redis/redis.service';

describe('UNRULED API E2E Security & Health Checks', () => {
  let app: INestApplication;
  const jwtService = new JwtService({});

  beforeAll(async () => {
    process.env.JWT_CUSTOMER_SECRET = 'e2e-customer-secret';
    process.env.JWT_ADMIN_SECRET = 'e2e-admin-secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController, AdminController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
            admin: {
              findUnique: jest.fn().mockResolvedValue({
                id: 'adm_1',
                email: 'admin@unruled.store',
                fullName: 'Director',
                role: 'SUPER_ADMIN',
                isActive: true,
              }),
            },
          },
        },
        {
          provide: RedisService,
          useValue: { isRedisReady: () => false },
        },
        {
          provide: AdminService,
          useValue: {
            getDashboardOverview: jest.fn().mockResolvedValue({ kpis: { totalOrders: 1 } }),
          },
        },
        JwtService,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api', { exclude: ['health', 'metrics'] });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns 200 ok', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.brand).toBe('UNRULED');
        expect(res.body.status).toBe('ok');
      });
  });

  it('GET /api/admin/overview rejects unauthenticated access (401)', () => {
    return request(app.getHttpServer()).get('/api/admin/overview').expect(401);
  });

  it('GET /api/admin/overview rejects valid customer JWT (401)', () => {
    const customerJwt = jwtService.sign(
      { sub: 'cust_1', email: 'c@unruled.store', tokenType: 'customer' },
      { secret: process.env.JWT_CUSTOMER_SECRET },
    );
    return request(app.getHttpServer())
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${customerJwt}`)
      .expect(401);
  });

  it('GET /api/admin/overview allows valid admin JWT (200)', () => {
    const adminJwt = jwtService.sign(
      {
        sub: 'adm_1',
        email: 'admin@unruled.store',
        role: 'SUPER_ADMIN',
        tokenType: 'admin',
      },
      { secret: process.env.JWT_ADMIN_SECRET },
    );
    return request(app.getHttpServer())
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminJwt}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.success).toBe(true);
      });
  });
});
