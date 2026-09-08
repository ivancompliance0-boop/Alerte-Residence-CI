import { Injectable } from '@nestjs/common';
import {
  SubscriptionPlan,
  UserRole,
  FREE_LISTING_LIMIT,
  PLAN_LISTING_LIMITS,
  isPlanAtLeast,
} from '@alerte-residence/shared';

/**
 * Résout la formule Pro active d'un utilisateur (propriétaire individuel ou agence).
 * Attend un `user` tel que fourni par `@CurrentUser()` (entité User + relation `organization` chargée).
 */
@Injectable()
export class PlanService {
  getActivePlan(user: any): SubscriptionPlan | null {
    const now = new Date();

    if (user.role === UserRole.AGENCY_STAFF && user.organization) {
      const entitledUntil = user.organization.entitledUntil ? new Date(user.organization.entitledUntil) : null;
      return entitledUntil && entitledUntil > now ? user.organization.subscriptionPlan : null;
    }

    const premiumUntil = user.premiumUntil ? new Date(user.premiumUntil) : null;
    return premiumUntil && premiumUntil > now ? user.subscriptionPlan : null;
  }

  getListingLimit(user: any): number {
    const plan = this.getActivePlan(user);
    return plan ? PLAN_LISTING_LIMITS[plan] : FREE_LISTING_LIMIT;
  }

  isAtLeast(user: any, minPlan: SubscriptionPlan): boolean {
    return isPlanAtLeast(this.getActivePlan(user), minPlan);
  }
}
