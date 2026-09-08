import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CurrentUser } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { SendChatMessageSchema, SendChatMessageDto } from '@alerte-residence/shared';

@Controller('bookings/:id/messages')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get()
  async list(@Param('id') bookingId: string, @CurrentUser() user: any) {
    return this.chatService.listMessages(bookingId, user);
  }

  @Post()
  async send(
    @Param('id') bookingId: string,
    @Body(new ZodValidationPipe(SendChatMessageSchema)) dto: SendChatMessageDto,
    @CurrentUser() user: any,
  ) {
    return this.chatService.sendMessage(bookingId, user, dto);
  }
}
