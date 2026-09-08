import { Module } from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { PropertiesController } from './properties.controller';
import { StorageModule } from '../storage/storage.module';
import { PlanModule } from '../../common/services/plan.module';

@Module({
  imports: [StorageModule, PlanModule],
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}
