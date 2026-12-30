import { Controller, Get, Post, Patch, Param, Body, ParseUUIDPipe } from '@nestjs/common';
import { z } from 'zod';
import { ContactService } from './contact.service';
import { Public, Roles } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ContactMessageSchema, ContactMessageDto, UserRole } from '@alerte-residence/shared';

const SetHandledSchema = z.object({ handled: z.boolean() });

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

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  async setHandled(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(SetHandledSchema)) dto: z.infer<typeof SetHandledSchema>,
  ) {
    return this.contactService.setHandled(id, dto.handled);
  }
}
