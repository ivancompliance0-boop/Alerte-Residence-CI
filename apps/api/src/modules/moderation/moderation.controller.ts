import {
  Controller,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
  UsePipes,
} from '@nestjs/common';
import { Request } from 'express';
import { ModerationService } from './moderation.service';
import { SlaService } from './sla.service';
import { Roles, CurrentUser } from '../../common/decorators';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  UpdateReportStatusSchema,
  UpdateReportStatusDto,
  UserRole,
} from '@alerte-residence/shared';

@Controller('moderation')
@UseGuards(RolesGuard)
export class ModerationController {
  constructor(
    private readonly moderationService: ModerationService,
    private readonly slaService: SlaService,
  ) {}

  @Roles(UserRole.MODERATOR, UserRole.ADMIN, UserRole.ORG_MEMBER)
  @Post('reports/:id/status')
  @UsePipes(new ZodValidationPipe(UpdateReportStatusSchema))
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateReportStatusDto,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    return this.moderationService.updateStatus(id, dto, user, ip);
  }

  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  @Post('reports/:id/duplicate')
  async markAsDuplicate(
    @Param('id') id: string,
    @Body('masterReportId') masterReportId: string,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    return this.moderationService.markAsDuplicate(id, masterReportId, user, ip);
  }

  @Roles(UserRole.MODERATOR, UserRole.ADMIN)
  @Post('sla/run')
  async triggerSlaPass() {
    return this.slaService.checkAndEscalateOverdueReports();
  }
}
