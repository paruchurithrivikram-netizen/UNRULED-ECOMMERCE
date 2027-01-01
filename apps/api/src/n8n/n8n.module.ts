import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { N8nController } from './n8n.controller';
import { N8nService } from './n8n.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [N8nController],
  providers: [N8nService],
  exports: [N8nService],
})
export class N8nModule {}
