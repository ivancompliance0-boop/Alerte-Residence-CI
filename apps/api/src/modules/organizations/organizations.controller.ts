import { Controller, Get, Post, Param, Body, ParseUUIDPipe } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { Public, CurrentUser, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateAgencyMemberSchema, CreateAgencyMemberDto, UserRole } from '@alerte-residence/shared';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Public()
  @Get()
  async getOrganizations() {
    return this.organizationsService.findAll();
  }

  @Roles(UserRole.AGENCY_STAFF)
  @Get('members')
  async listMembers(@CurrentUser() user: any) {
    return this.organizationsService.listMembers(user);
  }

  @Roles(UserRole.AGENCY_STAFF)
  @Post('members')
  async addMember(@Body(new ZodValidationPipe(CreateAgencyMemberSchema)) dto: CreateAgencyMemberDto, @CurrentUser() user: any) {
    return this.organizationsService.addMember(user, dto);
  }

  @Public()
  @Get(':id')
  async getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.organizationsService.findById(id);
  }
}
