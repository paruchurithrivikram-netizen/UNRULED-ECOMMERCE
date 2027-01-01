import { Injectable, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import { createHmac } from 'crypto';
import { WebhookDeliveryStatus } from '@prisma/client';

export interface NotificationJobPayload {
  userId?: string | null;
  email?: string;
  phone?: string;
  title: string;
  message: string;
  type: 'ORDER' | 'PROMO' | 'SYSTEM' | 'STOCK';
  linkUrl?: string;
}

export interface N8nWebhookJobPayload {
  event: string;
  payload: Record<string, unknown>;
}

@Injectable()
export class QueueService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() @InjectQueue('notifications') private readonly notifQueue?: Queue,
    @Optional() @InjectQueue('n8n-webhooks') private readonly n8nQueue?: Queue,
    @Optional() @InjectQueue('invoices') private readonly invoiceQueue?: Queue,
  ) {}

  async enqueueNotification(data: NotificationJobPayload): Promise<void> {
    if (this.notifQueue && process.env.REDIS_URL) {
      try {
        await this.notifQueue.add('send-notification', data, {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 200,
        });
        return;
      } catch (err) {
        console.warn('BullMQ notif enqueue fallback:', err instanceof Error ? err.message : err);
      }
    }
    // Non-blocking background execution when Redis queue unavailable
    setImmediate(() => {
      this.processNotificationDirect(data).catch((e) =>
        console.warn('Background notif error:', e),
      );
    });
  }

  async enqueueN8nEvent(event: string, payload: Record<string, unknown>): Promise<void> {
    const jobData: N8nWebhookJobPayload = { event, payload };
    if (this.n8nQueue && process.env.REDIS_URL) {
      try {
        await this.n8nQueue.add('dispatch-n8n', jobData, {
          attempts: 4,
          backoff: { type: 'exponential', delay: 3000 },
          removeOnComplete: 500,
        });
        return;
      } catch (err) {
        console.warn('BullMQ n8n enqueue fallback:', err instanceof Error ? err.message : err);
      }
    }
    setImmediate(() => {
      this.dispatchN8nDirect(event, payload).catch((e) =>
        console.warn('Background n8n dispatch error:', e),
      );
    });
  }

  async enqueueInvoiceGeneration(orderId: string): Promise<void> {
    if (this.invoiceQueue && process.env.REDIS_URL) {
      try {
        await this.invoiceQueue.add(
          'generate-invoice',
          { orderId },
          { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 200 },
        );
        return;
      } catch {
        // Fallback async
      }
    }
  }

  async processNotificationDirect(data: NotificationJobPayload): Promise<void> {
    await this.prisma.notification.create({
      data: {
        userId: data.userId ?? null,
        title: data.title,
        message: data.message,
        type: data.type,
        linkUrl: data.linkUrl ?? null,
      },
    });

    if (data.email && process.env.SMTP_HOST && process.env.SMTP_USER) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: `"UNRULED" <${process.env.SMTP_USER}>`,
        to: data.email,
        subject: data.title,
        text: data.message,
      });
    }
  }

  async dispatchN8nDirect(
    event: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const endpoints = await this.prisma.n8nWebhookEndpoint.findMany({
      where: {
        isActive: true,
        events: { has: event },
      },
    });

    if (endpoints.length === 0) return;

    const secret =
      process.env.N8N_WEBHOOK_SIGNING_SECRET || 'unruled-n8n-dev-signing-secret';

    for (const endpoint of endpoints) {
      const envelope = {
        event,
        timestamp: new Date().toISOString(),
        source: 'unruled-api',
        data: payload,
      };
      const rawBody = JSON.stringify(envelope);
      const signature = createHmac('sha256', secret).update(rawBody).digest('hex');

      const delivery = await this.prisma.n8nWebhookDelivery.create({
        data: {
          endpointId: endpoint.id,
          event,
          payloadJson: envelope as any,
          status: WebhookDeliveryStatus.PENDING,
          attempts: 1,
        },
      });

      try {
        const res = await fetch(endpoint.targetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-UNRULED-EVENT': event,
            'X-UNRULED-SIGNATURE': signature,
            ...(endpoint.secretHeader
              ? { 'X-UNRULED-SECRET-TAG': endpoint.secretHeader }
              : {}),
          },
          body: rawBody,
          signal: AbortSignal.timeout(8000),
        });

        await this.prisma.n8nWebhookDelivery.update({
          where: { id: delivery.id },
          data: {
            httpStatus: res.status,
            status: res.ok
              ? WebhookDeliveryStatus.DELIVERED
              : WebhookDeliveryStatus.FAILED,
            deliveredAt: res.ok ? new Date() : null,
            errorMessage: res.ok ? null : `HTTP ${res.status}`,
          },
        });
      } catch (err) {
        await this.prisma.n8nWebhookDelivery.update({
          where: { id: delivery.id },
          data: {
            status: WebhookDeliveryStatus.FAILED,
            errorMessage: err instanceof Error ? err.message : 'Network error',
          },
        });
      }
    }
  }
}
