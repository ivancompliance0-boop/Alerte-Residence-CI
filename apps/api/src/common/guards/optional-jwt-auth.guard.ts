import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Pour une route publique dont la réponse dépend de la personne connectée :
 * un jeton valide renseigne l'utilisateur, son absence (ou un jeton invalide) laisse la requête passer en visiteur.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(_err: any, user: any) {
    return user || null;
  }
}
