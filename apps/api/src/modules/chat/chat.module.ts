import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { BookingsModule } from '../bookings/bookings.module';
import { PlanModule } from '../../common/services/plan.module';

@Module({
  imports: [BookingsModule, PlanModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
