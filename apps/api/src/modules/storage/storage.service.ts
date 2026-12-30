import { Injectable, BadRequestException } from '@nestjs/common';
import * as path from 'path';
import { StorageProvider } from './storage-provider.interface';
import { LocalStorageProvider } from './providers/local-storage.provider';
import { S3StorageProvider } from './providers/s3-storage.provider';

// Contrôle de l'en-tête binaire avant stockage. Le nom et le type déclarés viennent du client.
function matchesHeader(bytes: Buffer, mime: string): boolean {
  if (!Buffer.isBuffer(bytes)) return false;
  const tag = (offset: number, size: number) => bytes.toString('latin1', offset, offset + size);
  switch (mime) {
    case 'image/jpeg': return bytes.subarray(0, 3).toString('hex') === 'ffd8ff';
    case 'image/png': return bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
    case 'image/webp': return tag(0, 4) === 'RIFF' && tag(8, 4) === 'WEBP';
    case 'application/pdf': return tag(0, 5) === '%PDF-';
    case 'image/heic':
    case 'video/mp4': {
      if (bytes.length < 16 || tag(4, 4) !== 'ftyp') return false;
      const end = bytes.readUInt32BE(0);
      if (end < 16 || end > bytes.length || end % 4 !== 0) return false;
      const brands = mime === 'image/heic'
        ? ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs']
        : ['isom', 'iso2', 'iso4', 'iso5', 'iso6', 'mp41', 'mp42', 'avc1', 'M4V ', 'dash'];
      // Marque principale puis marques compatibles, après la version mineure.
      for (let i = 8; i < Math.min(end, 1024); i += 4) {
        if (i !== 12 && brands.includes(tag(i, 4))) return true;
      }
      return false;
    }
    default: return false;
  }
}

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

    // L'extension enregistrée découle du type autorisé, jamais du nom fourni par le client :
    // un « page.html » annoncé comme image/png est stocké (et servi) en .png, pas en .html.
    const extensionByMimeType: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/heic': '.heic',
      'video/mp4': '.mp4',
      'application/pdf': '.pdf',
    };
    const safeExtension = extensionByMimeType[file.mimetype];

    if (!Object.prototype.hasOwnProperty.call(extensionByMimeType, file.mimetype)) {
      throw new BadRequestException(
        `Type de fichier non autorisé (${file.mimetype}). Formats acceptés : JPEG, PNG, WEBP, HEIC, MP4, PDF.`,
      );
    }

    if (!matchesHeader(file.buffer, file.mimetype)) {
      throw new BadRequestException('Le contenu du fichier ne correspond pas au format annoncé.');
    }

    return this.provider.uploadFile({
      buffer: file.buffer,
      filename: `${path.basename(file.originalname, path.extname(file.originalname))}${safeExtension}`,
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
