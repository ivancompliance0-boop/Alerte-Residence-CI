import { Injectable, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { Organization, User } from '../../database/entities';
import { AgencyRole, CreateAgencyMemberDto, AGENCY_TEAM_MIN_PLAN } from '@alerte-residence/shared';
import { PlanService } from '../../common/services/plan.service';

/** Seuls champs d'une agence exposés sans authentification. */
export const PUBLIC_ORGANIZATION_FIELDS = ['id', 'name', 'sector', 'type', 'commune', 'contactEmail'] as const;

@Injectable()
export class OrganizationsService {
  constructor(
    private dataSource: DataSource,
    private planService: PlanService,
  ) {}

  async findAll() {
    return this.dataSource.getRepository(Organization).find({
      order: { name: 'ASC' },
      select: [...PUBLIC_ORGANIZATION_FIELDS],
    });
  }

  /** Fiche publique : jamais le téléphone, le n° d'agrément ni la formule d'abonnement. */
  async findById(id: string) {
    return this.dataSource.getRepository(Organization).findOne({
      where: { id },
      select: [...PUBLIC_ORGANIZATION_FIELDS],
    });
  }

  async listMembers(manager: any) {
    this.assertManager(manager);
    const userRepo = this.dataSource.getRepository(User);
    const members = await userRepo.find({
      where: { organizationId: manager.organizationId },
      order: { createdAt: 'ASC' },
    });
    return members.map((m) => ({
      id: m.id,
      fullName: m.fullName,
      email: m.email,
      agencyRole: m.agencyRole,
      createdAt: m.createdAt,
    }));
  }

  async addMember(manager: any, dto: CreateAgencyMemberDto) {
    this.assertManager(manager);

    if (!this.planService.isAtLeast(manager, AGENCY_TEAM_MIN_PLAN)) {
      throw new BadRequestException(
        'La gestion d\'équipe est disponible à partir de la formule Pro Argent. Passez à une formule supérieure dans Espace Pro.',
      );
    }

    const userRepo = this.dataSource.getRepository(User);
    const email = dto.email.toLowerCase().trim();
    const existing = await userRepo.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException('Un compte existe déjà avec cette adresse email.');
    }

    const temporaryPassword = crypto.randomBytes(6).toString('base64url');
    const passwordHash = await bcrypt.hash(temporaryPassword, 10);

    const member = await userRepo.save(
      userRepo.create({
        email,
        passwordHash,
        fullName: dto.fullName.trim(),
        phone: dto.phone,
        role: manager.role,
        organizationId: manager.organizationId,
        agencyRole: AgencyRole.STAFF,
        commune: manager.organization?.commune,
      }),
    );

    return {
      id: member.id,
      fullName: member.fullName,
      email: member.email,
      temporaryPassword,
    };
  }

  private assertManager(manager: any) {
    if (!manager.organizationId || manager.agencyRole !== AgencyRole.MANAGER) {
      throw new ForbiddenException('Seul le Manager de l\'agence peut gérer les membres de l\'équipe.');
    }
  }
}
