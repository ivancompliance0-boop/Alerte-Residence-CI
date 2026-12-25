import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource } from 'typeorm';
import { User } from '../../database/entities';
import { getRequiredSecret } from '../../config/secrets';
import { ACCOUNT_SUSPENDED_MESSAGE } from './auth.service';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  fullName: string;
  organizationId?: string | null;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private dataSource: DataSource) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: getRequiredSecret('JWT_ACCESS_SECRET', 'dev_access_secret_super_secure_key_min_32_chars_2026!'),
    });
  }

  async validate(payload: JwtPayload) {
    const userRepo = this.dataSource.getRepository(User);
    const user = await userRepo.findOne({
      where: { id: payload.sub },
      relations: ['organization'],
    });

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException('Compte temporairement verrouillé.');
    }

    if (user.suspendedAt) {
      throw new UnauthorizedException(ACCOUNT_SUSPENDED_MESSAGE);
    }

    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }
}
