import { Module } from '@nestjs/common';
import { TrackingReportsService } from './tracking-reports.service';
import { TrackingReportsController } from './tracking-reports.controller';
import { PlanModule } from '../../common/services/plan.module';

@Module({
  imports: [PlanModule],
  controllers: [TrackingReportsController],
  providers: [TrackingReportsService],
})
export class TrackingReportsModule {}
