import { Controller, Post, Get, Patch, Param, Body } from '@nestjs/common';
import { RatingsService } from './ratings.service';
import { Public, CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateRatingSchema, CreateRatingDto, ModerateRatingSchema, ModerateRatingDto, UserRole } from '@alerte-residence/shared';

@Controller()
export class RatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  @Post('bookings/:id/rating')
  async create(
    @Param('id') bookingId: string,
    @Body(new ZodValidationPipe(CreateRatingSchema)) dto: CreateRatingDto,
    @CurrentUser() user: any,
  ) {
    return this.ratingsService.create(bookingId, dto, user);
  }

  @Public()
  @Get('properties/:id/ratings')
  async listForProperty(@Param('id') propertyId: string) {
    return this.ratingsService.listForProperty(propertyId);
  }

  @Roles(UserRole.ADMIN)
  @Get('ratings/pending')
  async listPending() {
    return this.ratingsService.listPending();
  }

  @Roles(UserRole.ADMIN)
  @Patch('ratings/:id/moderate')
  async moderate(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ModerateRatingSchema)) dto: ModerateRatingDto,
    @CurrentUser() admin: any,
  ) {
    return this.ratingsService.moderate(id, dto, admin);
  }
}
