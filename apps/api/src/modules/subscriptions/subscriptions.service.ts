import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Subscription, User, Organization } from '../../database/entities';

@Injectable()
export class SubscriptionsService {
  constructor(private dataSource: DataSource) {}

  async getMySubscription(user: any) {
    const subRepo = this.dataSource.getRepository(Subscription);
    const userRepo = this.dataSource.getRepository(User);
    const orgRepo = this.dataSource.getRepository(Organization);

    const currentUser = await userRepo.findOne({
      where: { id: user.id },
      relations: ['organization'],
    });

    const now = new Date();
    const isPremium = currentUser?.premiumUntil ? currentUser.premiumUntil > now : false;
    const isOrgEntitled = currentUser?.organization?.entitledUntil ? currentUser.organization.entitledUntil > now : false;

    const latestUserSubscription = await subRepo.findOne({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
      relations: ['payments'],
    });

    let latestOrgSubscription = null;
    if (currentUser?.organizationId) {
      latestOrgSubscription = await subRepo.findOne({
        where: { organizationId: currentUser.organizationId },
        order: { createdAt: 'DESC' },
        relations: ['payments'],
      });
    }

    return {
      hasActiveSubscription: isPremium || isOrgEntitled,
      premiumUntil: currentUser?.premiumUntil ? currentUser.premiumUntil.toISOString() : null,
      organizationEntitledUntil: currentUser?.organization?.entitledUntil ? currentUser.organization.entitledUntil.toISOString() : null,
      organizationPlan: currentUser?.organization?.subscriptionPlan || null,
      userSubscription: latestUserSubscription,
      organizationSubscription: latestOrgSubscription,
    };
  }

  async getEntitlementStatus(user: any) {
    const now = new Date();
    const isUserPremium = user.premiumUntil ? new Date(user.premiumUntil) > now : false;
    const isOrgEntitled = user.organization?.entitledUntil ? new Date(user.organization.entitledUntil) > now : false;

    return {
      entitled: isUserPremium || isOrgEntitled || user.role === 'admin' || user.role === 'moderator',
      isUserPremium,
      isOrgEntitled,
      role: user.role,
    };
  }
}
