import {
  Controller,
  Post,
  Patch,
  Delete,
  Get,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PropertiesService } from './properties.service';
import { Public, CurrentUser, Roles } from '../../common/decorators';
import { RolesGuard } from '../../common/guards/roles.guard';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  CreatePropertySchema,
  CreatePropertyDto,
  UpdatePropertySchema,
  UpdatePropertyDto,
  PublishPropertySchema,
  PublishPropertyDto,
  CreateBoostSchema,
  CreateBoostDto,
  SearchPropertiesQuerySchema,
  SearchPropertiesQueryDto,
  UserRole,
} from '@alerte-residence/shared';

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Post()
  async create(@Body(new ZodValidationPipe(CreatePropertySchema)) dto: CreatePropertyDto, @CurrentUser() user: any) {
    return this.propertiesService.create(dto, user);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Get('mine')
  async myProperties(@CurrentUser() user: any) {
    return this.propertiesService.myProperties(user);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Patch(':id')
  async update(@Param('id') id: string, @Body(new ZodValidationPipe(UpdatePropertySchema)) dto: UpdatePropertyDto, @CurrentUser() user: any) {
    return this.propertiesService.update(id, dto, user);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Post(':id/publish')
  async publish(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(PublishPropertySchema)) dto: PublishPropertyDto,
    @CurrentUser() user: any,
  ) {
    return this.propertiesService.publish(id, user, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Post(':id/unpublish')
  async unpublish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.propertiesService.unpublish(id, user);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.propertiesService.remove(id, user);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Post(':id/boost')
  async boost(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CreateBoostSchema)) dto: CreateBoostDto,
    @CurrentUser() user: any,
  ) {
    return this.propertiesService.createBoost(id, dto, user);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Post(':id/photos')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  async addPhoto(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @CurrentUser() user: any) {
    if (!file) {
      throw new BadRequestException('Le fichier est requis.');
    }
    return this.propertiesService.addPhoto(id, file, user);
  }

  @Public()
  @Get()
  async search(@Query(new ZodValidationPipe(SearchPropertiesQuerySchema)) query: SearchPropertiesQueryDto) {
    return this.propertiesService.search(query);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  async getById(@Param('id') id: string, @CurrentUser() viewer: any) {
    return this.propertiesService.findVisibleById(id, viewer);
  }
}
