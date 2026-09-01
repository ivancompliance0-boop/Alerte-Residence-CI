import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Notification } from '../../database/entities';

@Injectable()
export class NotificationsService {
  constructor(private dataSource: DataSource) {}

  async getUserNotifications(userId: string) {
    return this.dataSource.getRepository(Notification).find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async markAsRead(notificationId: string, userId: string) {
    const repo = this.dataSource.getRepository(Notification);
    await repo.update({ id: notificationId, userId }, { isRead: true });
    return { success: true };
  }

  async markAllAsRead(userId: string) {
    const repo = this.dataSource.getRepository(Notification);
    await repo.update({ userId, isRead: false }, { isRead: true });
    return { success: true };
  }
}
