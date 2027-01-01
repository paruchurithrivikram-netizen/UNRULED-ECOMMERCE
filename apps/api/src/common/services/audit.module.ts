import { Global, Injectable, Module } from '@nestjs/common';
import { ActorType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    actorType: ActorType;
    actorId?: string | null;
    action: string;
    resource: string;
    resourceId?: string | null;
    metadata?: Record<string, unknown>;
    ipAddress?: string | null;
  }): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorType: params.actorType,
          actorId: params.actorId ?? null,
          action: params.action,
          resource: params.resource,
          resourceId: params.resourceId ?? null,
          metadataJson: (params.metadata as any) ?? undefined,
          ipAddress: params.ipAddress ?? null,
        },
      });
    } catch (err) {
      console.warn('Audit log write skipped:', err instanceof Error ? err.message : err);
    }
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
