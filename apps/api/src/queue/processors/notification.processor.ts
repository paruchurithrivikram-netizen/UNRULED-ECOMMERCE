import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QueueService, NotificationJobPayload } from '../queue.service';

@Processor('notifications')
export class NotificationProcessor extends WorkerHost {
  constructor(private readonly queueService: QueueService) {
    super();
  }

  async process(job: Job<NotificationJobPayload>): Promise<void> {
    await this.queueService.processNotificationDirect(job.data);
  }
}
