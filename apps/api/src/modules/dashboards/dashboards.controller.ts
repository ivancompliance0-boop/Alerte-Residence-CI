import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { DashboardsService } from './dashboards.service';
import { Roles, CurrentUser } from '../../common/decorators';
import { RolesGuard } from '../../common/guards/roles.guard';
import { EntitlementGuard } from '../../common/guards/entitlement.guard';
import { UserRole } from '@alerte-residence/shared';

@Controller('dashboards')
@UseGuards(RolesGuard, EntitlementGuard)
export class DashboardsController {
  constructor(private readonly dashboardsService: DashboardsService) {}

  @Roles(UserRole.ORG_MEMBER, UserRole.MODERATOR, UserRole.ADMIN, UserRole.CITIZEN)
  @Get('summary')
  async getSummary(
    @CurrentUser() user: any,
    @Query('commune') commune?: string,
    @Query('category') category?: string,
    @Query('organizationId') organizationId?: string,
  ) {
    return this.dashboardsService.getSummary(user, { commune, category, organizationId });
  }

  @Roles(UserRole.ORG_MEMBER, UserRole.MODERATOR, UserRole.ADMIN)
  @Get('export')
  async exportData(
    @CurrentUser() user: any,
    @Res() res: Response,
    @Query('commune') commune?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('format') format: 'csv' | 'json' = 'csv',
  ) {
    const result = await this.dashboardsService.exportData(user, { commune, category, status, format });

    if (format === 'json') {
      return res.json(result);
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="alerte-residence-export-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(result);
  }
}
