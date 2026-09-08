import { Controller, Get, Post } from '@nestjs/common';
import { TrackingReportsService } from './tracking-reports.service';
import { CurrentUser, Roles } from '../../common/decorators';
import { UserRole } from '@alerte-residence/shared';

@Controller('tracking-reports')
@Roles(UserRole.OWNER, UserRole.AGENCY_STAFF)
export class TrackingReportsController {
  constructor(private readonly trackingReportsService: TrackingReportsService) {}

  @Get()
  async list(@CurrentUser() user: any) {
    return this.trackingReportsService.listForCurrentUser(user);
  }

  @Post('generate')
  async generate(@CurrentUser() user: any) {
    return this.trackingReportsService.generateForCurrentUser(user);
  }
}
