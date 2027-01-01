import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdjustmentReason } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
    private readonly redis: RedisService,
  ) {}

  async listInventory(filter?: 'all' | 'low' | 'out') {
    const items = await this.prisma.inventory.findMany({
      include: {
        variant: {
          include: {
            product: { select: { id: true, name: true, sku: true, slug: true } },
          },
        },
        adjustments: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { admin: { select: { fullName: true } } },
        },
      },
      orderBy: { stockQuantity: 'asc' },
    });

    if (filter === 'out') {
      return items.filter((i) => i.stockQuantity <= 0);
    }
    if (filter === 'low') {
      return items.filter(
        (i) => i.stockQuantity > 0 && i.stockQuantity <= i.lowStockThreshold,
      );
    }
    return items;
  }

  async adjustStock(
    inventoryId: string,
    adminId: string,
    delta: number,
    reason: AdjustmentReason,
    note?: string,
  ) {
    const inv = await this.prisma.inventory.findUnique({
      where: { id: inventoryId },
      include: { variant: { include: { product: true } } },
    });
    if (!inv) throw new NotFoundException('Inventory item not found');

    const newQty = inv.stockQuantity + delta;
    if (newQty < 0) {
      throw new BadRequestException('Stock quantity cannot be negative');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.inventory.update({
        where: { id: inventoryId },
        data: { stockQuantity: newQty },
      });
      await tx.inventoryAdjustment.create({
        data: {
          inventoryId,
          adminId,
          delta,
          previousQty: inv.stockQuantity,
          newQty,
          reason,
          note,
        },
      });
      return next;
    });

    await this.redis.delByPrefix('products:');
    await this.redis.delByPrefix('home:');

    if (newQty <= inv.lowStockThreshold) {
      await this.queueService.enqueueN8nEvent('inventory.low_stock', {
        inventoryId,
        sku: inv.variant.sku,
        productName: inv.variant.product.name,
        remaining: newQty,
        threshold: inv.lowStockThreshold,
      });
    }

    return updated;
  }

  async listAdjustments(limit = 100) {
    return this.prisma.inventoryAdjustment.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        admin: { select: { fullName: true, email: true } },
        inventory: {
          include: {
            variant: {
              include: { product: { select: { name: true, sku: true } } },
            },
          },
        },
      },
    });
  }
}
