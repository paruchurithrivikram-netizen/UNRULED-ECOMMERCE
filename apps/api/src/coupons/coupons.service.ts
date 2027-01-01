import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DiscountType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async validateCoupon(
    code: string,
    subtotalPaise: number,
    tx?: Prisma.TransactionClient,
  ) {
    const db = tx ?? this.prisma;
    const normalized = code.trim().toUpperCase();
    const coupon = await db.coupon.findUnique({
      where: { code: normalized },
    });

    if (!coupon || !coupon.isActive) {
      throw new NotFoundException('Invalid or inactive promo code');
    }

    const now = new Date();
    if (coupon.startsAt > now) {
      throw new BadRequestException('This promo code is not active yet');
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      throw new BadRequestException('This promo code has expired');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('This promo code has reached its redemption limit');
    }
    if (subtotalPaise < coupon.minOrderPaise) {
      throw new BadRequestException(
        `Minimum order of ₹${(coupon.minOrderPaise / 100).toFixed(0)} required for ${coupon.code}`,
      );
    }

    let discountPaise = 0;
    if (coupon.discountType === DiscountType.PERCENT) {
      discountPaise = Math.round((subtotalPaise * coupon.discountValue) / 100);
      if (coupon.maxDiscountPaise) {
        discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
      }
    } else {
      discountPaise = Math.min(subtotalPaise, coupon.discountValue);
    }

    return {
      couponId: coupon.id,
      code: coupon.code,
      description: coupon.description,
      discountPaise,
    };
  }

  async listAll() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async create(data: {
    code: string;
    description?: string;
    discountType: DiscountType;
    discountValue: number;
    minOrderPaise?: number;
    maxDiscountPaise?: number;
    usageLimit?: number;
    expiresAt?: string;
    isActive?: boolean;
  }) {
    const code = data.code.trim().toUpperCase();
    const exists = await this.prisma.coupon.findUnique({ where: { code } });
    if (exists) throw new ConflictException('Coupon code already exists');

    return this.prisma.coupon.create({
      data: {
        code,
        description: data.description,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderPaise: data.minOrderPaise ?? 0,
        maxDiscountPaise: data.maxDiscountPaise ?? null,
        usageLimit: data.usageLimit ?? null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async update(id: string, data: Partial<{ isActive: boolean; description: string; discountValue: number }>) {
    return this.prisma.coupon.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.prisma.coupon.delete({ where: { id } });
    return { deleted: true };
  }
}
