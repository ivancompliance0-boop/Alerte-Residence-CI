import { Module } from '@nestjs/common';
import { ModerationService } from './moderation.service';
import { ModerationController } from './moderation.controller';
import { SlaService } from './sla.service';

@Module({
  controllers: [ModerationController],
  providers: [ModerationService, SlaService],
  exports: [ModerationService, SlaService],
})
export class ModerationModule {}
