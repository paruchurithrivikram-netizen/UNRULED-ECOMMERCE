import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  async listForUser(userId?: string) {
    return this.prisma.notification.findMany({
      where: userId
        ? { OR: [{ userId }, { userId: null }] }
        : { userId: null },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async markRead(id: string, userId: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    return { read: true };
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { readAll: true };
  }

  async submitContact(data: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
  }) {
    const inquiry = await this.prisma.contactInquiry.create({
      data,
    });

    await this.queueService.enqueueN8nEvent('contact.submitted', {
      inquiryId: inquiry.id,
      ...data,
    });

    return inquiry;
  }

  async listInquiries() {
    return this.prisma.contactInquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
