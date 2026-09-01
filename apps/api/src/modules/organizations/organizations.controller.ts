import { Controller, Get, Param } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { Public } from '../../common/decorators';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Public()
  @Get()
  async getOrganizations() {
    return this.organizationsService.findAll();
  }

  @Public()
  @Get(':id')
  async getById(@Param('id') id: string) {
    return this.organizationsService.findById(id);
  }
}
