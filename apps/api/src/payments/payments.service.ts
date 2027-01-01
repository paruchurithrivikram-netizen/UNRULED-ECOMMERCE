import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import Razorpay from 'razorpay';
import { createHmac, timingSafeEqual } from 'crypto';
import {
  ActorType,
  OrderStatus,
  PaymentMethod,
  PaymentRecordStatus,
  PaymentStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../common/services/audit.module';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
    private readonly auditService: AuditService,
  ) {}

  private getRazorpayClient(): Razorpay {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret || keyId.includes('replace_me')) {
      throw new ServiceUnavailableException(
        'Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured on the server.',
      );
    }
    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  }

  verifyCheckoutSignature(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    secretOverride?: string,
  ): boolean {
    const secret = secretOverride || process.env.RAZORPAY_KEY_SECRET;
    if (!secret) return false;
    const expected = createHmac('sha256', secret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(razorpaySignature, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  verifyWebhookSignature(
    rawBody: Buffer,
    signatureHeader: string,
    webhookSecretOverride?: string,
  ): boolean {
    const secret = webhookSecretOverride || process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || !signatureHeader) return false;
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async createRazorpayOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.paymentMethod !== PaymentMethod.RAZORPAY) {
      throw new BadRequestException('Order payment method is not Razorpay');
    }
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new ConflictException('Order has already been paid');
    }

    // Reuse existing CREATED Razorpay order if already provisioned for this order (prevents duplicate charges)
    const existingCreated = order.payments.find(
      (p) => p.razorpayOrderId && p.status === PaymentRecordStatus.CREATED,
    );
    if (existingCreated?.razorpayOrderId) {
      return {
        razorpayOrderId: existingCreated.razorpayOrderId,
        amountPaise: order.totalPaise,
        currency: 'INR',
        keyId: process.env.RAZORPAY_KEY_ID,
        orderNumber: order.orderNumber,
      };
    }

    const rzp = this.getRazorpayClient();
    const rzpOrder = await rzp.orders.create({
      amount: order.totalPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId,
      },
    });

    const latestPayment = order.payments[0];
    if (latestPayment) {
      await this.prisma.payment.update({
        where: { id: latestPayment.id },
        data: { razorpayOrderId: rzpOrder.id },
      });
    } else {
      await this.prisma.payment.create({
        data: {
          orderId: order.id,
          provider: PaymentMethod.RAZORPAY,
          razorpayOrderId: rzpOrder.id,
          amountPaise: order.totalPaise,
          currency: 'INR',
          status: PaymentRecordStatus.CREATED,
        },
      });
    }

    return {
      razorpayOrderId: rzpOrder.id,
      amountPaise: order.totalPaise,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
      orderNumber: order.orderNumber,
    };
  }

  async verifyRazorpayPayment(
    userId: string,
    body: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    },
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: body.orderId, userId },
      include: { items: true, payments: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    // Idempotency guard: prevent duplicate payment processing
    const alreadyCaptured = order.payments.find(
      (p) =>
        p.razorpayPaymentId === body.razorpayPaymentId &&
        p.status === PaymentRecordStatus.CAPTURED,
    );
    if (alreadyCaptured && order.paymentStatus === PaymentStatus.PAID) {
      return { verified: true, alreadyProcessed: true, order };
    }

    const isValid = this.verifyCheckoutSignature(
      body.razorpayOrderId,
      body.razorpayPaymentId,
      body.razorpaySignature,
    );
    if (!isValid) {
      await this.prisma.payment.updateMany({
        where: { orderId: order.id, razorpayOrderId: body.razorpayOrderId },
        data: {
          status: PaymentRecordStatus.FAILED,
          failureReason: 'Invalid Razorpay HMAC-SHA256 signature',
        },
      });
      throw new UnauthorizedException('Payment signature verification failed');
    }

    const rzp = this.getRazorpayClient();
    const fetchedPayment = await rzp.payments.fetch(body.razorpayPaymentId);
    if (
      Number(fetchedPayment.amount) !== order.totalPaise ||
      fetchedPayment.order_id !== body.razorpayOrderId
    ) {
      throw new BadRequestException('Payment amount or order mismatch');
    }

    const updatedOrder = await this.markOrderPaidTransactional({
      orderId: order.id,
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      razorpaySignature: body.razorpaySignature,
      method: fetchedPayment.method || 'online',
    });

    return { verified: true, order: updatedOrder };
  }

  async markOrderPaidTransactional(params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature?: string;
    method?: string;
    webhookPayload?: unknown;
  }) {
    const order = await this.prisma.$transaction(async (tx) => {
      const existingOrder = await tx.order.findUnique({
        where: { id: params.orderId },
        include: { items: true },
      });
      if (!existingOrder) throw new NotFoundException('Order not found');

      if (existingOrder.paymentStatus === PaymentStatus.PAID) {
        return existingOrder;
      }

      await tx.payment.updateMany({
        where: { orderId: existingOrder.id, razorpayOrderId: params.razorpayOrderId },
        data: {
          razorpayPaymentId: params.razorpayPaymentId,
          razorpaySignature: params.razorpaySignature ?? undefined,
          method: params.method ?? 'razorpay',
          status: PaymentRecordStatus.CAPTURED,
          webhookPayloadJson: (params.webhookPayload as any) ?? undefined,
          verifiedAt: new Date(),
        },
      });

      const confirmed = await tx.order.update({
        where: { id: existingOrder.id },
        data: {
          paymentStatus: PaymentStatus.PAID,
          status:
            existingOrder.status === OrderStatus.PENDING
              ? OrderStatus.CONFIRMED
              : existingOrder.status,
        },
        include: { items: true, payments: true },
      });

      for (const item of existingOrder.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { soldCount: { increment: item.quantity } },
        });
      }

      const cart = await tx.cart.findUnique({
        where: { userId: existingOrder.userId },
      });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }

      return confirmed;
    });

    await this.queueService.enqueueInvoiceGeneration(order.id);
    await this.queueService.enqueueNotification({
      userId: order.userId,
      email: order.customerEmail,
      phone: order.customerPhone,
      title: `Payment Verified — Order ${order.orderNumber}`,
      message: `We received ₹${(order.totalPaise / 100).toFixed(
        2,
      )}. Your UNRULED order is now confirmed.`,
      type: 'ORDER',
      linkUrl: `/track-order?orderNumber=${order.orderNumber}`,
    });

    await this.queueService.enqueueN8nEvent('order.paid', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayPaymentId: params.razorpayPaymentId,
      amountPaise: order.totalPaise,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
    });

    return order;
  }

  async handleWebhook(rawBody: Buffer, signature: string) {
    if (!this.verifyWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedException('Invalid Razorpay webhook signature');
    }

    const payload = JSON.parse(rawBody.toString('utf8'));
    const event: string = payload.event;
    const paymentEntity = payload?.payload?.payment?.entity;

    if (!paymentEntity?.order_id) {
      return { ignored: true, event };
    }

    const paymentRow = await this.prisma.payment.findUnique({
      where: { razorpayOrderId: paymentEntity.order_id },
      include: { order: true },
    });
    if (!paymentRow) {
      return { ignored: true, reason: 'Payment record not found' };
    }

    if (event === 'payment.captured' || event === 'order.paid') {
      await this.markOrderPaidTransactional({
        orderId: paymentRow.orderId,
        razorpayOrderId: paymentEntity.order_id,
        razorpayPaymentId: paymentEntity.id,
        method: paymentEntity.method,
        webhookPayload: payload,
      });
    } else if (event === 'payment.failed') {
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: paymentRow.id },
          data: {
            status: PaymentRecordStatus.FAILED,
            failureReason:
              paymentEntity.error_description || 'Razorpay payment failed',
            webhookPayloadJson: payload,
          },
        });
        if (paymentRow.order.paymentStatus !== PaymentStatus.PAID) {
          await tx.order.update({
            where: { id: paymentRow.orderId },
            data: { paymentStatus: PaymentStatus.FAILED },
          });
        }
      });
    } else if (event === 'refund.processed') {
      const refundEntity = payload?.payload?.refund?.entity;
      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: paymentRow.id },
          data: {
            status: PaymentRecordStatus.REFUNDED,
            refundId: refundEntity?.id ?? paymentRow.refundId,
            refundAmountPaise:
              refundEntity?.amount ?? paymentRow.refundAmountPaise,
            webhookPayloadJson: payload,
          },
        });
        await tx.order.update({
          where: { id: paymentRow.orderId },
          data: {
            paymentStatus: PaymentStatus.REFUNDED,
            status: OrderStatus.REFUNDED,
          },
        });
      });
    }

    return { processed: true, event };
  }

  async adminIssueRefund(
    orderId: string,
    adminId: string,
    amountPaise?: number,
    reason?: string,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const capturedPayment = order.payments.find(
      (p) => p.status === PaymentRecordStatus.CAPTURED && p.razorpayPaymentId,
    );
    if (!capturedPayment?.razorpayPaymentId) {
      throw new BadRequestException(
        'No captured Razorpay payment found to refund for this order',
      );
    }

    const refundAmount = amountPaise ?? capturedPayment.amountPaise;
    const rzp = this.getRazorpayClient();
    const refund = await rzp.payments.refund(capturedPayment.razorpayPaymentId, {
      amount: refundAmount,
      notes: { reason: reason || 'Admin initiated refund', orderNumber: order.orderNumber },
    });

    const isFull = refundAmount >= capturedPayment.amountPaise;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: capturedPayment.id },
        data: {
          status: PaymentRecordStatus.REFUNDED,
          refundId: refund.id,
          refundAmountPaise: refundAmount,
        },
      });
      return tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: isFull
            ? PaymentStatus.REFUNDED
            : PaymentStatus.PARTIALLY_REFUNDED,
          status: isFull ? OrderStatus.REFUNDED : order.status,
        },
      });
    });

    await this.auditService.log({
      actorType: ActorType.ADMIN,
      actorId: adminId,
      action: 'ADMIN_RAZORPAY_REFUND',
      resource: 'Order',
      resourceId: order.id,
      metadata: { refundId: refund.id, refundAmount, reason },
    });

    await this.queueService.enqueueN8nEvent('order.refunded', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      refundId: refund.id,
      refundAmountPaise: refundAmount,
    });

    return { refundId: refund.id, order: updated };
  }
}
