import { Controller, Get, Post, Body } from '@nestjs/common';
import { ContactService } from './contact.service';
import { Public, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ContactMessageSchema, ContactMessageDto, UserRole } from '@alerte-residence/shared';

@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Post()
  async create(@Body(new ZodValidationPipe(ContactMessageSchema)) dto: ContactMessageDto) {
    return this.contactService.create(dto);
  }

  @Roles(UserRole.ADMIN)
  @Get()
  async findAll() {
    return this.contactService.findAll();
  }
}
