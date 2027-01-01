import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActorType,
  AdjustmentReason,
  OrderStatus,
  PaymentMethod,
  PaymentRecordStatus,
  PaymentStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CouponsService } from '../coupons/coupons.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../common/services/audit.module';
import { RedisService } from '../redis/redis.service';

export interface CreateOrderInput {
  items: Array<{ variantId: string; quantity: number }>;
  shippingAddress: {
    fullName: string;
    phone: string;
    email?: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
  };
  paymentMethod: PaymentMethod;
  couponCode?: string;
  notes?: string;
  idempotencyKey: string;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly couponsService: CouponsService,
    private readonly queueService: QueueService,
    private readonly auditService: AuditService,
    private readonly redis: RedisService,
  ) {}

  async createOrder(userId: string, input: CreateOrderInput) {
    if (!input.items || input.items.length === 0) {
      throw new BadRequestException('Your order must contain at least one item');
    }

    const existingIdempotent = await this.prisma.order.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { items: true, payments: true },
    });
    if (existingIdempotent) {
      if (existingIdempotent.userId !== userId) {
        throw new ConflictException('Idempotency key already used');
      }
      return existingIdempotent;
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Customer not found');

    // Merge duplicate variantIds in payload cleanly
    const mergedMap = new Map<string, number>();
    for (const item of input.items) {
      if (item.quantity < 1) {
        throw new BadRequestException('Item quantity must be at least 1');
      }
      mergedMap.set(item.variantId, (mergedMap.get(item.variantId) || 0) + item.quantity);
    }

    const lowStockAlerts: Array<{
      variantId: string;
      sku: string;
      productName: string;
      remaining: number;
      threshold: number;
    }> = [];

    const order = await this.prisma.$transaction(async (tx) => {
      let subtotalPaise = 0;
      const lineItemsToCreate: Array<{
        productId: string;
        variantId: string;
        productName: string;
        sku: string;
        size: string;
        color: string;
        imageUrl: string;
        unitPricePaise: number;
        quantity: number;
        totalPaise: number;
      }> = [];

      for (const [variantId, qty] of mergedMap.entries()) {
        const variant = await tx.productVariant.findUnique({
          where: { id: variantId },
          include: {
            product: true,
            inventory: true,
          },
        });

        if (!variant || !variant.isActive || !variant.product.isActive) {
          throw new BadRequestException('One or more selected items are unavailable');
        }
        if (!variant.inventory) {
          throw new BadRequestException(`Inventory record missing for ${variant.sku}`);
        }

        // Atomic conditional stock decrement inside PostgreSQL transaction
        const decremented = await tx.inventory.updateMany({
          where: {
            id: variant.inventory.id,
            stockQuantity: { gte: qty },
          },
          data: {
            stockQuantity: { decrement: qty },
          },
        });

        if (decremented.count === 0) {
          throw new BadRequestException(
            `Insufficient stock for ${variant.product.name} (${variant.size} / ${variant.color})`,
          );
        }

        const previousQty = variant.inventory.stockQuantity;
        const newQty = previousQty - qty;

        if (newQty <= variant.inventory.lowStockThreshold) {
          lowStockAlerts.push({
            variantId: variant.id,
            sku: variant.sku,
            productName: variant.product.name,
            remaining: newQty,
            threshold: variant.inventory.lowStockThreshold,
          });
        }

        const unitPricePaise =
          variant.priceOverridePaise ?? variant.product.sellingPricePaise;
        const lineTotalPaise = unitPricePaise * qty;
        subtotalPaise += lineTotalPaise;

        lineItemsToCreate.push({
          productId: variant.productId,
          variantId: variant.id,
          productName: variant.product.name,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          imageUrl: variant.imageUrl || variant.product.images[0] || '',
          unitPricePaise,
          quantity: qty,
          totalPaise: lineTotalPaise,
        });
      }

      let discountPaise = 0;
      let couponId: string | null = null;
      let normalizedCode: string | null = null;

      if (input.couponCode?.trim()) {
        const validated = await this.couponsService.validateCoupon(
          input.couponCode,
          subtotalPaise,
          tx,
        );
        discountPaise = validated.discountPaise;
        couponId = validated.couponId;
        normalizedCode = validated.code;

        await tx.coupon.update({
          where: { id: couponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
      const shippingPaise = taxablePaise >= 199900 ? 0 : 9900; // Free shipping >= ₹1,999
      const taxPaise = 0; // MRP-inclusive GST pricing standard in India D2C
      const totalPaise = taxablePaise + shippingPaise + taxPaise;

      const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randTag = Math.floor(1000 + Math.random() * 9000);
      const orderNumber = `UNR-${dateTag}-${randTag}`;

      const isCod = input.paymentMethod === PaymentMethod.COD;

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: isCod ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
          paymentMethod: input.paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          subtotalPaise,
          discountPaise,
          shippingPaise,
          taxPaise,
          totalPaise,
          couponId,
          couponCode: normalizedCode,
          customerName: input.shippingAddress.fullName.trim(),
          customerEmail:
            input.shippingAddress.email?.trim() ||
            user.email ||
            `${user.phone}@customer.unruled.store`,
          customerPhone: input.shippingAddress.phone.trim(),
          shippingAddressJson: input.shippingAddress as any,
          idempotencyKey: input.idempotencyKey,
          notes: input.notes,
          items: {
            create: lineItemsToCreate,
          },
          payments: {
            create: {
              provider: input.paymentMethod,
              method: isCod ? 'cod' : undefined,
              amountPaise: totalPaise,
              currency: 'INR',
              status: PaymentRecordStatus.CREATED,
            },
          },
        },
        include: {
          items: true,
          payments: true,
        },
      });

      // Record InventoryAdjustments tied to created Order ID
      for (const line of lineItemsToCreate) {
        const inv = await tx.inventory.findUnique({
          where: { variantId: line.variantId },
        });
        if (inv) {
          await tx.inventoryAdjustment.create({
            data: {
              inventoryId: inv.id,
              orderId: createdOrder.id,
              delta: -line.quantity,
              previousQty: inv.stockQuantity + line.quantity,
              newQty: inv.stockQuantity,
              reason: AdjustmentReason.ORDER_PLACED,
              note: `Order ${createdOrder.orderNumber}`,
            },
          });
        }
        if (isCod) {
          await tx.product.update({
            where: { id: line.productId },
            data: { soldCount: { increment: line.quantity } },
          });
        }
      }

      if (isCod) {
        const cart = await tx.cart.findUnique({ where: { userId } });
        if (cart) {
          await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        }
      }

      return createdOrder;
    }, { maxWait: 10000, timeout: 15000 });

    await this.redis.delByPrefix('products:');
    await this.redis.delByPrefix('home:');

    // Offload non-critical tasks to BullMQ / async workers (never block checkout!)
    await this.queueService.enqueueNotification({
      userId,
      email: order.customerEmail,
      phone: order.customerPhone,
      title: `Order ${order.orderNumber} Placed`,
      message:
        order.paymentMethod === PaymentMethod.COD
          ? `Your Cash on Delivery order (${order.orderNumber}) for ₹${(
              order.totalPaise / 100
            ).toFixed(2)} is confirmed.`
          : `Your order (${order.orderNumber}) is awaiting Razorpay payment confirmation.`,
      type: 'ORDER',
      linkUrl: `/track-order?orderNumber=${order.orderNumber}`,
    });

    await this.queueService.enqueueN8nEvent('order.created', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      status: order.status,
      totalPaise: order.totalPaise,
      items: order.items,
      shippingAddress: order.shippingAddressJson,
    });

    for (const alert of lowStockAlerts) {
      await this.queueService.enqueueN8nEvent('inventory.low_stock', alert);
    }

    return order;
  }

  async listCustomerOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { placedAt: 'desc' },
      include: {
        items: true,
        payments: {
          select: {
            id: true,
            provider: true,
            method: true,
            status: true,
            amountPaise: true,
            razorpayOrderId: true,
            razorpayPaymentId: true,
            verifiedAt: true,
          },
        },
      },
    });
  }

  async getCustomerOrder(userId: string, orderNumber: string) {
    const order = await this.prisma.order.findFirst({
      where: { userId, orderNumber },
      include: {
        items: true,
        payments: true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async trackOrderPublic(orderNumber: string, contact: string) {
    const normalizedContact = contact.trim().toLowerCase();
    const order = await this.prisma.order.findUnique({
      where: { orderNumber: orderNumber.trim().toUpperCase() },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('No order found with that Order Number');
    }

    const emailMatch = order.customerEmail.toLowerCase() === normalizedContact;
    const phoneDigits = order.customerPhone.replace(/\D/g, '');
    const contactDigits = contact.replace(/\D/g, '');
    const phoneMatch =
      contactDigits.length >= 6 && phoneDigits.endsWith(contactDigits.slice(-10));

    if (!emailMatch && !phoneMatch) {
      throw new NotFoundException(
        'Order details could not be verified with the provided email or phone',
      );
    }

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalPaise: order.totalPaise,
      placedAt: order.placedAt,
      shippedAt: order.shippedAt,
      deliveredAt: order.deliveredAt,
      courierName: order.courierName,
      trackingNumber: order.trackingNumber,
      trackingUrl: order.trackingUrl,
      customerName: order.customerName,
      items: order.items,
    };
  }

  async cancelCustomerOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    if (
      order.status !== OrderStatus.PENDING &&
      order.status !== OrderStatus.CONFIRMED
    ) {
      throw new BadRequestException(
        'Only PENDING or CONFIRMED orders can be cancelled directly',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        const inv = await tx.inventory.findUnique({
          where: { variantId: item.variantId },
        });
        if (inv) {
          await tx.inventory.update({
            where: { id: inv.id },
            data: { stockQuantity: { increment: item.quantity } },
          });
          await tx.inventoryAdjustment.create({
            data: {
              inventoryId: inv.id,
              orderId: order.id,
              delta: item.quantity,
              previousQty: inv.stockQuantity,
              newQty: inv.stockQuantity + item.quantity,
              reason: AdjustmentReason.ORDER_CANCELLED,
              note: `Cancelled by customer (${order.orderNumber})`,
            },
          });
        }
      }

      return tx.order.update({
        where: { id: order.id },
        data: { status: OrderStatus.CANCELLED },
        include: { items: true },
      });
    });

    await this.redis.delByPrefix('products:');
    await this.queueService.enqueueN8nEvent('order.cancelled', {
      orderId: updated.id,
      orderNumber: updated.orderNumber,
    });

    return updated;
  }

  // --- ADMIN ORDER MANAGEMENT ---

  async adminListOrders(filters: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(filters.page || 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit || 25)));
    const skip = (page - 1) * limit;

    const where: any = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.paymentStatus ? { paymentStatus: filters.paymentStatus } : {}),
      ...(filters.search
        ? {
            OR: [
              { orderNumber: { contains: filters.search, mode: 'insensitive' } },
              { customerName: { contains: filters.search, mode: 'insensitive' } },
              { customerEmail: { contains: filters.search, mode: 'insensitive' } },
              { customerPhone: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy: { placedAt: 'desc' },
        skip,
        take: limit,
        include: {
          items: true,
          payments: true,
          user: { select: { id: true, fullName: true, email: true, phone: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      items,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async adminUpdateOrderStatus(
    orderId: string,
    adminId: string,
    data: {
      status: OrderStatus;
      courierName?: string;
      trackingNumber?: string;
      trackingUrl?: string;
    },
  ) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: data.status,
        courierName: data.courierName ?? order.courierName,
        trackingNumber: data.trackingNumber ?? order.trackingNumber,
        trackingUrl: data.trackingUrl ?? order.trackingUrl,
        shippedAt:
          data.status === OrderStatus.SHIPPED && !order.shippedAt
            ? new Date()
            : order.shippedAt,
        deliveredAt:
          data.status === OrderStatus.DELIVERED && !order.deliveredAt
            ? new Date()
            : order.deliveredAt,
      },
      include: { items: true, payments: true },
    });

    await this.auditService.log({
      actorType: ActorType.ADMIN,
      actorId: adminId,
      action: 'ADMIN_ORDER_STATUS_UPDATE',
      resource: 'Order',
      resourceId: order.id,
      metadata: data as unknown as Record<string, unknown>,
    });

    await this.queueService.enqueueNotification({
      userId: order.userId,
      email: order.customerEmail,
      phone: order.customerPhone,
      title: `Order ${order.orderNumber} is now ${data.status}`,
      message: updated.trackingNumber
        ? `Courier: ${updated.courierName || 'Express'} • AWB: ${updated.trackingNumber}`
        : `Your UNRULED order status has been updated to ${data.status}.`,
      type: 'ORDER',
      linkUrl: `/track-order?orderNumber=${order.orderNumber}`,
    });

    const n8nEvent =
      data.status === OrderStatus.SHIPPED ? 'order.shipped' : 'order.status_updated';
    await this.queueService.enqueueN8nEvent(n8nEvent, {
      orderId: updated.id,
      orderNumber: updated.orderNumber,
      status: updated.status,
      courierName: updated.courierName,
      trackingNumber: updated.trackingNumber,
      trackingUrl: updated.trackingUrl,
      customerName: updated.customerName,
      customerEmail: updated.customerEmail,
      customerPhone: updated.customerPhone,
    });

    return updated;
  }
}
