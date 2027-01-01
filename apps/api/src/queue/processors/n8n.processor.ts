import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QueueService, N8nWebhookJobPayload } from '../queue.service';

@Processor('n8n-webhooks')
export class N8nProcessor extends WorkerHost {
  constructor(private readonly queueService: QueueService) {
    super();
  }

  async process(job: Job<N8nWebhookJobPayload>): Promise<void> {
    await this.queueService.dispatchN8nDirect(job.data.event, job.data.payload);
  }
}
