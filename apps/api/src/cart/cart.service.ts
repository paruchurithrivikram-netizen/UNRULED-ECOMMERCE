import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getCart(userId: string) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            variant: {
              include: {
                inventory: true,
                product: {
                  select: {
                    id: true,
                    name: true,
                    slug: true,
                    sellingPricePaise: true,
                    originalPricePaise: true,
                    images: true,
                    isActive: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const items = cart.items.map((item) => {
      const unitPricePaise =
        item.variant.priceOverridePaise ?? item.variant.product.sellingPricePaise;
      const available =
        (item.variant.inventory?.stockQuantity ?? 0) -
        (item.variant.inventory?.reservedQuantity ?? 0);
      return {
        id: item.id,
        variantId: item.variantId,
        quantity: item.quantity,
        unitPricePaise,
        lineTotalPaise: unitPricePaise * item.quantity,
        availableStock: Math.max(0, available),
        variant: item.variant,
      };
    });

    const subtotalPaise = items.reduce((sum, i) => sum + i.lineTotalPaise, 0);
    return { id: cart.id, items, subtotalPaise };
  }

  async addItem(userId: string, variantId: string, quantity = 1) {
    if (quantity < 1) throw new BadRequestException('Quantity must be >= 1');

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { inventory: true, product: true },
    });
    if (!variant || !variant.isActive || !variant.product.isActive) {
      throw new NotFoundException('Product variant not available');
    }

    const available =
      (variant.inventory?.stockQuantity ?? 0) -
      (variant.inventory?.reservedQuantity ?? 0);

    const cart = await this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });

    const existing = await this.prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
    });
    const desiredQty = (existing?.quantity ?? 0) + quantity;
    if (desiredQty > available) {
      throw new BadRequestException(
        `Only ${Math.max(0, available)} unit(s) available for ${variant.product.name} (${variant.size} / ${variant.color})`,
      );
    }

    await this.prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      update: { quantity: desiredQty },
      create: { cartId: cart.id, variantId, quantity: desiredQty },
    });

    return this.getCart(userId);
  }

  async updateItemQty(userId: string, variantId: string, quantity: number) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) return this.getCart(userId);

    if (quantity <= 0) {
      await this.prisma.cartItem.deleteMany({
        where: { cartId: cart.id, variantId },
      });
      return this.getCart(userId);
    }

    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { inventory: true },
    });
    if (!variant) throw new NotFoundException('Variant not found');

    const available =
      (variant.inventory?.stockQuantity ?? 0) -
      (variant.inventory?.reservedQuantity ?? 0);
    if (quantity > available) {
      throw new BadRequestException(`Only ${Math.max(0, available)} left in stock`);
    }

    await this.prisma.cartItem.updateMany({
      where: { cartId: cart.id, variantId },
      data: { quantity },
    });
    return this.getCart(userId);
  }

  async removeItem(userId: string, variantId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (cart) {
      await this.prisma.cartItem.deleteMany({
        where: { cartId: cart.id, variantId },
      });
    }
    return this.getCart(userId);
  }

  async mergeGuestCart(
    userId: string,
    items: Array<{ variantId: string; quantity: number }>,
  ) {
    for (const item of items) {
      try {
        await this.addItem(userId, item.variantId, item.quantity);
      } catch {
        // Ignore stale or out-of-stock guest items cleanly
      }
    }
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (cart) {
      await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
    return { cleared: true };
  }
}
