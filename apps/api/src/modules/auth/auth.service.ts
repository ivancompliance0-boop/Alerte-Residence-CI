import { Injectable, UnauthorizedException, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { User, RefreshToken, PasswordResetToken, Organization } from '../../database/entities';
import { UserRole, AgencyRole, RegisterDto, LoginDto, ForgotPasswordDto, ResetPasswordDto, ChangePasswordDto } from '@alerte-residence/shared';
import { AuditService } from '../audit/audit.service';

export const ACCOUNT_SUSPENDED_MESSAGE = 'Ce compte est suspendu. Contactez-nous via la page « Nous contacter ».';

@Injectable()
export class AuthService {
  constructor(
    private dataSource: DataSource,
    private jwtService: JwtService,
    private auditService: AuditService,
  ) {}

  async register(dto: RegisterDto, ipAddress?: string) {
    const userRepo = this.dataSource.getRepository(User);
    const orgRepo = this.dataSource.getRepository(Organization);

    const existing = await userRepo.findOne({ where: { email: dto.email.toLowerCase().trim() } });
    if (existing) {
      throw new ConflictException('Un compte existe déjà avec cette adresse email.');
    }

    // L'inscription crée toujours une nouvelle agence dont l'inscrit devient Manager :
    // rejoindre une agence existante passe exclusivement par l'invitation de son Manager.
    let organizationId: string | null = null;
    if (dto.role === UserRole.AGENCY_STAFF) {
      const agencyName = (dto.agencyName || '').trim();
      const nameTaken = await orgRepo
        .createQueryBuilder('o')
        .where('LOWER(o.name) = LOWER(:name)', { name: agencyName })
        .getExists();
      if (nameTaken) {
        throw new ConflictException(
          'Une agence porte déjà ce nom. Pour rejoindre une agence existante, demandez à son Manager de vous ajouter à l\'équipe.',
        );
      }
      const org = await orgRepo.save(
        orgRepo.create({
          name: agencyName,
          sector: 'Agence Immobilière & Conciergerie',
          type: 'agency',
          commune: dto.commune || 'Cocody',
          contactEmail: dto.email.toLowerCase().trim(),
          contactPhone: dto.phone,
          agencyLicenseNumber: dto.agencyLicenseNumber,
        }),
      );
      organizationId = org.id;
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await userRepo.save(
      userRepo.create({
        email: dto.email.toLowerCase().trim(),
        passwordHash,
        fullName: dto.fullName.trim(),
        phone: dto.phone,
        role: dto.role || UserRole.TRAVELER,
        commune: dto.commune,
        organizationId,
        agencyRole: dto.role === UserRole.AGENCY_STAFF ? AgencyRole.MANAGER : null,
      }),
    );

    await this.auditService.log({
      action: 'USER_REGISTERED',
      entityName: 'User',
      entityId: user.id,
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      ipAddress,
    });

    const tokens = await this.generateTokens(user, ipAddress);
    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  /**
   * Espace public (voyageurs, propriétaires, agences) et back-office sont strictement séparés :
   * un compte admin ne peut pas se connecter sur l'espace public et inversement, avec le même
   * message qu'un mauvais mot de passe pour ne pas révéler l'existence du compte interne.
   */
  async login(dto: LoginDto, userAgent?: string, ipAddress?: string, space: 'public' | 'backoffice' = 'public') {
    const userRepo = this.dataSource.getRepository(User);
    const user = await userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
      relations: ['organization'],
    });

    if (!user) {
      throw new UnauthorizedException('Identifiants incorrects.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(
        `Compte temporairement verrouillé pour des raisons de sécurité. Réessayez dans ${minutesLeft} minute(s).`,
      );
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // Verrouillage 15 min
        user.failedLoginAttempts = 0;
      }
      await userRepo.save(user);
      throw new UnauthorizedException('Identifiants incorrects.');
    }

    const isBackofficeAccount = user.role === UserRole.ADMIN;
    if (isBackofficeAccount !== (space === 'backoffice')) {
      throw new UnauthorizedException('Identifiants incorrects.');
    }

    if (user.suspendedAt) {
      throw new UnauthorizedException(ACCOUNT_SUSPENDED_MESSAGE);
    }

    // Réinitialiser les échecs
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await userRepo.save(user);

    await this.auditService.log({
      action: 'USER_LOGIN',
      entityName: 'User',
      entityId: user.id,
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      ipAddress,
    });

    const tokens = await this.generateTokens(user, ipAddress, userAgent);
    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshTokens(refreshTokenRaw: string, userAgent?: string, ipAddress?: string) {
    const tokenRepo = this.dataSource.getRepository(RefreshToken);
    const userRepo = this.dataSource.getRepository(User);

    const tokenHash = this.hashToken(refreshTokenRaw);
    const savedToken = await tokenRepo.findOne({
      where: { tokenHash, isRevoked: false },
      relations: ['user', 'user.organization'],
    });

    if (!savedToken || savedToken.expiresAt < new Date()) {
      throw new UnauthorizedException('Jeton d\'actualisation invalide ou expiré.');
    }

    // Révocation de l'ancien jeton (Rotation)
    savedToken.isRevoked = true;
    await tokenRepo.save(savedToken);

    const user = savedToken.user;
    if (user.suspendedAt) {
      throw new UnauthorizedException(ACCOUNT_SUSPENDED_MESSAGE);
    }
    const newTokens = await this.generateTokens(user, ipAddress, userAgent);

    return {
      user: this.sanitizeUser(user),
      ...newTokens,
    };
  }

  async forgotPassword(dto: ForgotPasswordDto, ipAddress?: string) {
    const userRepo = this.dataSource.getRepository(User);
    const tokenRepo = this.dataSource.getRepository(PasswordResetToken);

    const user = await userRepo.findOne({ where: { email: dto.email.toLowerCase().trim() } });
    if (!user) {
      // Retour silencieux pour éviter l'énumération d'adresses email
      return { message: 'Si cette adresse existe, un lien de réinitialisation vous a été envoyé.' };
    }

    const resetTokenRaw = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(resetTokenRaw);

    await tokenRepo.save(
      tokenRepo.create({
        tokenHash,
        userId: user.id,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 heure
      }),
    );

    // Le jeton donne accès au compte : jamais dans les logs ni la réponse en production.
    const isProduction = process.env.NODE_ENV === 'production';
    if (!isProduction) {
      console.log(`[AUTH] Password reset token for ${user.email}: ${resetTokenRaw}`);
    }

    return {
      message: 'Si cette adresse existe, un lien de réinitialisation vous a été envoyé.',
      ...(!isProduction ? { devResetToken: resetTokenRaw } : {}),
    };
  }

  async resetPassword(dto: ResetPasswordDto, ipAddress?: string) {
    const tokenRepo = this.dataSource.getRepository(PasswordResetToken);
    const userRepo = this.dataSource.getRepository(User);
    const refreshRepo = this.dataSource.getRepository(RefreshToken);

    const tokenHash = this.hashToken(dto.token);
    const savedToken = await tokenRepo.findOne({
      where: { tokenHash, isUsed: false },
      relations: ['user'],
    });

    if (!savedToken || savedToken.expiresAt < new Date()) {
      throw new BadRequestException('Jeton de réinitialisation invalide ou expiré.');
    }

    const user = savedToken.user;
    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await userRepo.save(user);

    savedToken.isUsed = true;
    await tokenRepo.save(savedToken);

    // Révoquer toutes les sessions existantes
    await refreshRepo.update({ userId: user.id }, { isRevoked: true });

    await this.auditService.log({
      action: 'PASSWORD_RESET_SUCCESS',
      entityName: 'User',
      entityId: user.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress,
    });

    return { message: 'Votre mot de passe a été mis à jour avec succès.' };
  }

  /**
   * Changement de mot de passe par l'utilisateur connecté. Les autres appareils sont déconnectés ;
   * celui qui fait la demande reçoit de nouveaux jetons et reste connecté.
   */
  async changePassword(userId: string, dto: ChangePasswordDto, ipAddress?: string, userAgent?: string) {
    const userRepo = this.dataSource.getRepository(User);
    const refreshRepo = this.dataSource.getRepository(RefreshToken);

    const user = await userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('Session invalide.');
    }

    const isMatch = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new BadRequestException('Le mot de passe actuel est incorrect.');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('Le nouveau mot de passe doit être différent de l\'actuel.');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await userRepo.save(user);

    await refreshRepo.update({ userId: user.id }, { isRevoked: true });

    await this.auditService.log({
      action: 'PASSWORD_CHANGE_SUCCESS',
      entityName: 'User',
      entityId: user.id,
      userId: user.id,
      userEmail: user.email,
      ipAddress,
    });

    const tokens = await this.generateTokens(user, ipAddress, userAgent);
    return { message: 'Votre mot de passe a été modifié.', ...tokens };
  }

  private async generateTokens(user: User, ipAddress?: string, userAgent?: string) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      organizationId: user.organizationId,
    };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    });

    const refreshTokenRaw = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(refreshTokenRaw);

    const tokenRepo = this.dataSource.getRepository(RefreshToken);
    await tokenRepo.save(
      tokenRepo.create({
        tokenHash,
        userId: user.id,
        userAgent,
        ipAddress,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 jours
      }),
    );

    return {
      accessToken,
      refreshToken: refreshTokenRaw,
      expiresIn: 900, // 15 min en secondes
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private sanitizeUser(user: User) {
    const { passwordHash, failedLoginAttempts, lockedUntil, ...rest } = user;
    return rest;
  }
}
