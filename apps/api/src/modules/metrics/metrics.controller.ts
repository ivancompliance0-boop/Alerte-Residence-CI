import { Controller, Get, UseGuards } from '@nestjs/common';
import { MetricsService } from './metrics.service';
import { Roles } from '../../common/decorators';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '@alerte-residence/shared';

@Controller('metrics')
@UseGuards(RolesGuard)
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @Get('product')
  async getProductMetrics() {
    return this.metricsService.getProductMetrics();
  }
}
