import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ContactMessage } from '../../database/entities';
import { ContactMessageDto } from '@alerte-residence/shared';

@Injectable()
export class ContactService {
  constructor(private dataSource: DataSource) {}

  async create(dto: ContactMessageDto) {
    const repo = this.dataSource.getRepository(ContactMessage);
    const saved = await repo.save(
      repo.create({
        name: dto.name.trim(),
        email: dto.email.toLowerCase().trim(),
        subject: dto.subject.trim(),
        message: dto.message.trim(),
      }),
    );
    console.log(`[CONTACT] Nouveau message de ${saved.name} <${saved.email}> — ${saved.subject}`);
    return { message: 'Votre message a bien été envoyé. Nous vous répondrons dans les meilleurs délais.' };
  }

  async findAll() {
    return this.dataSource.getRepository(ContactMessage).find({ order: { createdAt: 'DESC' } });
  }

  async setHandled(id: string, handled: boolean) {
    const repo = this.dataSource.getRepository(ContactMessage);
    const message = await repo.findOne({ where: { id } });
    if (!message) throw new NotFoundException('Message introuvable.');
    message.handledAt = handled ? new Date() : null;
    return repo.save(message);
  }
}
