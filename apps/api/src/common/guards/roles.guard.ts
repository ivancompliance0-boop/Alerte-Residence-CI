import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators';
import { UserRole } from '@alerte-residence/shared';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      throw new ForbiddenException('Utilisateur non authentifié');
    }

    if (user.role === UserRole.ADMIN) {
      return true; // L'administrateur a tous les accès
    }

    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      // Message volontairement neutre : ne jamais révéler la liste des rôles (dont le rôle interne).
      throw new ForbiddenException('Accès refusé.');
    }

    return true;
  }
}
