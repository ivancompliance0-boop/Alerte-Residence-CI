import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  Body,
  Req,
  UsePipes,
  UseInterceptors,
} from '@nestjs/common';
import { Request } from 'express';
import { ReportsService } from './reports.service';
import { Public, CurrentUser, Idempotent } from '../../common/decorators';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateReportSchema, CreateReportDto } from '@alerte-residence/shared';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Public()
  @Post()
  @Idempotent({ ttlSeconds: 86400 })
  @UseInterceptors(IdempotencyInterceptor)
  @UsePipes(new ZodValidationPipe(CreateReportSchema))
  async create(
    @Body() dto: CreateReportDto,
    @CurrentUser() user: any,
    @Req() req: Request,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    return this.reportsService.create(dto, user, ip);
  }

  @Public()
  @Get()
  async list(
    @Query('userId') userId?: string,
    @Query('organizationId') organizationId?: string,
    @Query('commune') commune?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('bbox') bbox?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reportsService.list({
      userId,
      organizationId,
      commune,
      category,
      status,
      severity,
      bbox,
      search,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Public()
  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.reportsService.findById(id);
  }
}
