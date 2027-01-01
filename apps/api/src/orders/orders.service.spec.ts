import { BadRequestException } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import { OrdersService } from './orders.service';

describe('OrdersService (Idempotency & Stock Safety)', () => {
  it('returns existing order without duplicating when idempotencyKey matches', async () => {
    const existingOrder = {
      id: 'ord_1',
      orderNumber: 'UNR-20261231-1001',
      userId: 'user_1',
      totalPaise: 179900,
    };

    const prismaMock: any = {
      order: { findUnique: jest.fn().mockResolvedValue(existingOrder) },
    };
    const service = new OrdersService(
      prismaMock,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const res = await service.createOrder('user_1', {
      items: [{ variantId: 'var_1', quantity: 1 }],
      shippingAddress: {
        fullName: 'Koushik',
        phone: '+919876543210',
        line1: 'Road 36',
        city: 'Hyderabad',
        state: 'TS',
        postalCode: '500033',
      },
      paymentMethod: PaymentMethod.COD,
      idempotencyKey: 'idem-key-123',
    });

    expect(res).toEqual(existingOrder);
  });

  it('rejects empty order cart', async () => {
    const service = new OrdersService(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(
      service.createOrder('user_1', {
        items: [],
        shippingAddress: {
          fullName: 'Koushik',
          phone: '+919876543210',
          line1: 'Road 36',
          city: 'Hyderabad',
          state: 'TS',
          postalCode: '500033',
        },
        paymentMethod: PaymentMethod.COD,
        idempotencyKey: 'idem-empty',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
