import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { ActorType, OrderStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../common/services/audit.module';

@Injectable()
export class N8nService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
    private readonly auditService: AuditService,
  ) {}

  verifyInboundAuth(
    apiKeyHeader?: string,
    signatureHeader?: string,
    rawBody?: Buffer,
  ): void {
    const expectedKey =
      process.env.N8N_INBOUND_API_KEY || 'unruled-n8n-inbound-dev-key';

    if (apiKeyHeader) {
      const a = Buffer.from(apiKeyHeader);
      const b = Buffer.from(expectedKey);
      if (a.length === b.length && timingSafeEqual(a, b)) {
        return;
      }
    }

    if (signatureHeader && rawBody) {
      const secret =
        process.env.N8N_WEBHOOK_SIGNING_SECRET || 'unruled-n8n-dev-signing-secret';
      const digest = createHmac('sha256', secret).update(rawBody).digest('hex');
      const a = Buffer.from(signatureHeader);
      const b = Buffer.from(digest);
      if (a.length === b.length && timingSafeEqual(a, b)) {
        return;
      }
    }

    throw new UnauthorizedException('Invalid n8n webhook credentials');
  }

  async handleInboundOrderTracking(body: {
    orderNumber: string;
    status?: OrderStatus;
    courierName?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  }) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber: body.orderNumber },
    });
    if (!order) {
      throw new NotFoundException(`Order ${body.orderNumber} not found`);
    }

    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: {
        status: body.status ?? order.status,
        courierName: body.courierName ?? order.courierName,
        trackingNumber: body.trackingNumber ?? order.trackingNumber,
        trackingUrl: body.trackingUrl ?? order.trackingUrl,
        shippedAt:
          body.status === OrderStatus.SHIPPED && !order.shippedAt
            ? new Date()
            : order.shippedAt,
        deliveredAt:
          body.status === OrderStatus.DELIVERED && !order.deliveredAt
            ? new Date()
            : order.deliveredAt,
      },
    });

    await this.queueService.enqueueNotification({
      userId: order.userId,
      email: order.customerEmail,
      title: `Order ${order.orderNumber} Updated`,
      message: `Status is now ${updated.status}${
        updated.trackingNumber ? ` (Tracking: ${updated.trackingNumber})` : ''
      }.`,
      type: 'ORDER',
      linkUrl: `/track-order?orderNumber=${order.orderNumber}`,
    });

    await this.auditService.log({
      actorType: ActorType.N8N,
      action: 'N8N_ORDER_TRACKING_UPDATE',
      resource: 'Order',
      resourceId: order.id,
      metadata: body as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async listEndpoints() {
    return this.prisma.n8nWebhookEndpoint.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsertEndpoint(data: {
    id?: string;
    name: string;
    targetUrl: string;
    events: string[];
    secretHeader?: string;
    isActive: boolean;
  }) {
    if (data.id) {
      return this.prisma.n8nWebhookEndpoint.update({
        where: { id: data.id },
        data: {
          name: data.name,
          targetUrl: data.targetUrl,
          events: data.events,
          secretHeader: data.secretHeader,
          isActive: data.isActive,
        },
      });
    }
    return this.prisma.n8nWebhookEndpoint.create({
      data: {
        name: data.name,
        targetUrl: data.targetUrl,
        events: data.events,
        secretHeader: data.secretHeader,
        isActive: data.isActive,
      },
    });
  }

  async deleteEndpoint(id: string) {
    return this.prisma.n8nWebhookEndpoint.delete({ where: { id } });
  }

  async listDeliveries(limit = 50) {
    return this.prisma.n8nWebhookDelivery.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        endpoint: { select: { name: true, targetUrl: true } },
      },
    });
  }

  async triggerTestEvent(event = 'n8n.test') {
    await this.queueService.dispatchN8nDirect(event, {
      message: 'UNRULED n8n webhook connectivity verification',
      brand: 'UNRULED',
      tagline: 'NO RULES. NO LIMITS.',
      triggeredAt: new Date().toISOString(),
    });
    return { dispatched: true, event };
  }
}
