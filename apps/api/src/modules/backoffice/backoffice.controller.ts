import { Controller, Get, Patch, Param, Query, Body, ParseUUIDPipe } from '@nestjs/common';
import { UserRole } from '@alerte-residence/shared';
import { CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  BackofficeService,
  ListUsersQuerySchema,
  ListUsersQuery,
  SetSuspensionSchema,
  SetSuspensionDto,
  ListPropertiesQuerySchema,
  ListPropertiesQuery,
  SetModerationSchema,
  SetModerationDto,
  ListPaymentsQuerySchema,
  ListPaymentsQuery,
  ListBookingsQuerySchema,
  ListBookingsQuery,
} from './backoffice.service';

@Controller('backoffice')
@Roles(UserRole.ADMIN)
export class BackofficeController {
  constructor(private readonly backofficeService: BackofficeService) {}

  @Get('overview')
  async getOverview() {
    return this.backofficeService.getOverview();
  }

  @Get('todo')
  async getTodoCounts() {
    return this.backofficeService.getTodoCounts();
  }

  @Get('properties')
  async listProperties(@Query(new ZodValidationPipe(ListPropertiesQuerySchema)) query: ListPropertiesQuery) {
    return this.backofficeService.listProperties(query);
  }

  @Patch('properties/:id/moderation')
  async setPropertyModeration(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(SetModerationSchema)) dto: SetModerationDto,
    @CurrentUser() operator: any,
  ) {
    return this.backofficeService.setPropertyModeration(id, dto, operator);
  }

  @Get('payments')
  async listPayments(@Query(new ZodValidationPipe(ListPaymentsQuerySchema)) query: ListPaymentsQuery) {
    return this.backofficeService.listPayments(query);
  }

  @Get('bookings')
  async listBookings(@Query(new ZodValidationPipe(ListBookingsQuerySchema)) query: ListBookingsQuery) {
    return this.backofficeService.listBookings(query);
  }

  @Get('users')
  async listUsers(@Query(new ZodValidationPipe(ListUsersQuerySchema)) query: ListUsersQuery) {
    return this.backofficeService.listUsers(query);
  }

  @Patch('users/:id/suspension')
  async setSuspension(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(SetSuspensionSchema)) dto: SetSuspensionDto,
    @CurrentUser() operator: any,
  ) {
    return this.backofficeService.setSuspension(id, dto, operator);
  }

  @Get('organizations')
  async listOrganizations() {
    return this.backofficeService.listOrganizations();
  }
}
