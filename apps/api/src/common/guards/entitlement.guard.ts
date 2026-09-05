import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@alerte-residence/shared';

@Injectable()
export class EntitlementGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('Utilisateur non authentifié');
    }

    if (user.role === UserRole.ADMIN) {
      return true;
    }

    const now = new Date();

    // Vérifier abonnement utilisateur direct ou abonnement organisation
    const userPremiumUntil = user.premiumUntil ? new Date(user.premiumUntil) : null;
    const orgEntitledUntil = user.organization?.entitledUntil ? new Date(user.organization.entitledUntil) : null;

    const isUserActive = userPremiumUntil && userPremiumUntil > now;
    const isOrgActive = orgEntitledUntil && orgEntitledUntil > now;

    if (!isUserActive && !isOrgActive) {
      throw new ForbiddenException(
        'Cette fonctionnalité nécessite un abonnement actif (Propriétaire ou Agence). Rendez-vous dans la section Abonnements pour souscrire.',
      );
    }

    return true;
  }
}
