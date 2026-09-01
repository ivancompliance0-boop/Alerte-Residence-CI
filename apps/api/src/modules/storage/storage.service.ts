import { Injectable, BadRequestException } from '@nestjs/common';
import { StorageProvider, UploadFileParams } from './storage-provider.interface';
import { LocalStorageProvider } from './providers/local-storage.provider';
import { S3StorageProvider } from './providers/s3-storage.provider';

@Injectable()
export class StorageService {
  private provider: StorageProvider;

  constructor(
    private localProvider: LocalStorageProvider,
    private s3Provider: S3StorageProvider,
  ) {
    const driver = process.env.STORAGE_DRIVER || 'local';
    this.provider = driver === 's3' ? this.s3Provider : this.localProvider;
  }

  async uploadFile(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Aucun fichier fourni.');
    }

    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/heic',
      'video/mp4',
      'application/pdf',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Type de fichier non autorisé (${file.mimetype}). Formats acceptés : JPEG, PNG, WEBP, MP4, PDF.`,
      );
    }

    return this.provider.uploadFile({
      buffer: file.buffer,
      filename: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });
  }

  async getPresignedUploadUrl(filename: string, mimeType: string) {
    if (this.provider.getPresignedUploadUrl) {
      return this.provider.getPresignedUploadUrl(filename, mimeType);
    }

    // Si le provider local ne supporte pas les presigned URLs, renvoyer l'URL standard d'upload
    const apiBase = process.env.API_BASE_URL || 'http://localhost:3001';
    return {
      uploadUrl: `${apiBase}/storage/upload`,
      fileUrl: '',
      key: '',
    };
  }
}
