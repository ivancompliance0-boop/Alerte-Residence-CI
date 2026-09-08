import { Controller, Get, Query, Res, UseGuards, BadRequestException } from '@nestjs/common';
import { Response } from 'express';
import { DashboardsService } from './dashboards.service';
import { Roles, CurrentUser } from '../../common/decorators';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PlanService } from '../../common/services/plan.service';
import { UserRole, SubscriptionPlan } from '@alerte-residence/shared';

/** Tableau de bord statistique et export CSV : avantage des formules Pro Argent et Pro Golden (cf. grille tarifaire). */
const DASHBOARD_MIN_PLAN = SubscriptionPlan.PRO_ARGENT;

@Controller('dashboards')
@UseGuards(RolesGuard)
export class DashboardsController {
  constructor(
    private readonly dashboardsService: DashboardsService,
    private readonly planService: PlanService,
  ) {}

  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Get('summary')
  async getSummary(
    @CurrentUser() user: any,
    @Query('commune') commune?: string,
    @Query('organizationId') organizationId?: string,
  ) {
    this.assertDashboardPlan(user);
    return this.dashboardsService.getSummary(user, { commune, organizationId });
  }

  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Get('export')
  async exportData(
    @CurrentUser() user: any,
    @Res() res: Response,
    @Query('commune') commune?: string,
    @Query('status') status?: string,
    @Query('format') format: 'csv' | 'json' = 'csv',
  ) {
    this.assertDashboardPlan(user);
    const result = await this.dashboardsService.exportData(user, { commune, status, format });

    if (format === 'json') {
      return res.json(result);
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="alerte-residence-export-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(result);
  }

  private assertDashboardPlan(user: any) {
    if (user.role === UserRole.ADMIN) return;
    if (!this.planService.isAtLeast(user, DASHBOARD_MIN_PLAN)) {
      throw new BadRequestException(
        'Le tableau de bord et l\'export sont disponibles à partir de la formule Pro Argent. Passez à cette formule dans Espace Pro.',
      );
    }
  }
}
