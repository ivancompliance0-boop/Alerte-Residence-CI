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
} from './backoffice.service';

@Controller('backoffice')
@Roles(UserRole.ADMIN)
export class BackofficeController {
  constructor(private readonly backofficeService: BackofficeService) {}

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
