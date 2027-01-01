import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QueueService } from './queue.service';
import { NotificationProcessor } from './processors/notification.processor';
import { N8nProcessor } from './processors/n8n.processor';

const redisUrl = process.env.REDIS_URL;

function parseRedisConnection(url: string) {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname || 'localhost',
      port: Number(parsed.port || 6379),
      password: parsed.password || undefined,
      username: parsed.username || undefined,
      maxRetriesPerRequest: null,
    };
  } catch {
    return { host: 'localhost', port: 6379, maxRetriesPerRequest: null };
  }
}

@Global()
@Module({
  imports: redisUrl
    ? [
        BullModule.forRoot({
          connection: parseRedisConnection(redisUrl),
        }),
        BullModule.registerQueue(
          { name: 'notifications' },
          { name: 'n8n-webhooks' },
          { name: 'invoices' },
        ),
      ]
    : [],
  providers: [
    QueueService,
    ...(redisUrl ? [NotificationProcessor, N8nProcessor] : []),
  ],
  exports: [QueueService],
})
export class QueueModule {}
