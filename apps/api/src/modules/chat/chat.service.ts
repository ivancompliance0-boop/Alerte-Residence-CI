import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ChatMessage, User, Organization } from '../../database/entities';
import { SendChatMessageDto, CHAT_MIN_PLAN } from '@alerte-residence/shared';
import { BookingsService } from '../bookings/bookings.service';
import { PlanService } from '../../common/services/plan.service';

@Injectable()
export class ChatService {
  constructor(
    private dataSource: DataSource,
    private bookingsService: BookingsService,
    private planService: PlanService,
  ) {}

  async listMessages(bookingId: string, user: any) {
    await this.bookingsService.getVisibleBooking(bookingId, user);
    const messages = await this.dataSource.getRepository(ChatMessage).find({
      where: { bookingId },
      relations: ['sender'],
      order: { createdAt: 'ASC' },
    });
    return messages.map((m) => this.format(m));
  }

  async sendMessage(bookingId: string, user: any, dto: SendChatMessageDto) {
    const booking = await this.bookingsService.getVisibleBooking(bookingId, user);
    await this.assertChatEligible(booking.property.ownerId, booking.property.organizationId);

    const chatRepo = this.dataSource.getRepository(ChatMessage);
    const saved = await chatRepo.save(chatRepo.create({ bookingId, senderId: user.id, body: dto.body.trim() }));
    const withSender = await chatRepo.findOne({ where: { id: saved.id }, relations: ['sender'] });
    return this.format(withSender!);
  }

  /** Le chat n'est disponible que si le propriétaire/agence du bien a un plan actif >= PRO_ARGENT. */
  private async assertChatEligible(ownerId: string, organizationId?: string | null) {
    let hostUser: any;

    if (organizationId) {
      const org = await this.dataSource.getRepository(Organization).findOne({ where: { id: organizationId } });
      hostUser = { role: 'agency_staff', organization: org };
    } else {
      hostUser = await this.dataSource.getRepository(User).findOne({ where: { id: ownerId } });
    }

    if (!this.planService.isAtLeast(hostUser, CHAT_MIN_PLAN)) {
      throw new BadRequestException(
        'Le chat intégré est disponible à partir de la formule Pro Argent pour le propriétaire de ce bien.',
      );
    }
  }

  private format(m: ChatMessage) {
    return {
      id: m.id,
      bookingId: m.bookingId,
      senderId: m.senderId,
      senderName: m.sender?.fullName,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    };
  }
}
