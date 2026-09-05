import {
  Controller,
  Post,
  Patch,
  Get,
  Param,
  Query,
  Body,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { Request } from 'express';
import { BookingsService } from './bookings.service';
import { CurrentUser, Idempotent } from '../../common/decorators';
import { IdempotencyInterceptor } from '../../common/interceptors/idempotency.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  CreateBookingSchema,
  CreateBookingDto,
  UpdateBookingStatusSchema,
  UpdateBookingStatusDto,
} from '@alerte-residence/shared';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @Idempotent({ ttlSeconds: 86400 })
  @UseInterceptors(IdempotencyInterceptor)
  async create(@Body(new ZodValidationPipe(CreateBookingSchema)) dto: CreateBookingDto, @CurrentUser() user: any, @Req() req: Request) {
    const ip = req.ip || req.socket.remoteAddress;
    return this.bookingsService.create(dto, user, ip);
  }

  @Get('mine')
  async myBookings(@CurrentUser() user: any) {
    return this.bookingsService.listForGuest(user);
  }

  @Get('received')
  async receivedBookings(@CurrentUser() user: any) {
    return this.bookingsService.listForOwner(user);
  }

  @Get(':id')
  async getById(@Param('id') id: string, @CurrentUser() user: any) {
    return this.bookingsService.findById(id, user);
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body(new ZodValidationPipe(UpdateBookingStatusSchema)) dto: UpdateBookingStatusDto, @CurrentUser() user: any) {
    return this.bookingsService.updateStatus(id, dto, user);
  }
}
