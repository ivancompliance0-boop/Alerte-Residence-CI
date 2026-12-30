import {
  Controller,
  Post,
  Get,
  Param,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { StorageService } from './storage.service';
import { Public, Roles } from '../../common/decorators';
import { UserRole } from '@alerte-residence/shared';

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  // Réservé aux comptes qui publient des annonces : jamais d'envoi de fichier anonyme.
  @Roles(UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN)
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 20 * 1024 * 1024 } }))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Le fichier est requis.');
    }
    return this.storageService.uploadFile(file);
  }

  @Public()
  @Get('files/:filename')
  async serveLocalFile(@Param('filename') filename: string, @Res() res: Response) {
    const uploadDir = path.resolve(process.env.STORAGE_LOCAL_DIR || './uploads');
    const filePath = path.join(uploadDir, path.basename(filename));

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Fichier introuvable.');
    }

    // Le navigateur ne doit jamais réinterpréter un fichier envoyé (ex. HTML déguisé en image).
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.sendFile(filePath);
  }
}
