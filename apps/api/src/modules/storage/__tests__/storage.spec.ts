import 'reflect-metadata';
import { describe, it, expect, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { UserRole } from '@alerte-residence/shared';
import { StorageService } from '../storage.service';
import { StorageController } from '../storage.controller';
import { IS_PUBLIC_KEY, ROLES_KEY } from '../../../common/decorators';

function buildService() {
  const uploadFile = vi.fn(async (params: any) => ({ url: 'http://x', key: 'k', ...params }));
  const service = new StorageService({ uploadFile } as any, { uploadFile } as any);
  return { service, uploadFile };
}

const file = (originalname: string, mimetype: string, buffer = Buffer.from('x')) =>
  ({ originalname, mimetype, size: buffer.length, buffer }) as Express.Multer.File;

describe('StorageService.uploadFile', () => {
  it('impose l\'extension du type autorisé, pas celle du nom fourni', async () => {
    const { service, uploadFile } = buildService();
    await service.uploadFile(file('page.html', 'image/png', Buffer.from('89504e470d0a1a0a', 'hex')));
    expect(uploadFile.mock.calls[0][0].filename).toBe('page.png');
  });

  it('conserve le nom d\'une photo légitime', async () => {
    const { service, uploadFile } = buildService();
    await service.uploadFile(file('salon.jpg', 'image/jpeg', Buffer.from('ffd8ffe0', 'hex')));
    expect(uploadFile.mock.calls[0][0].filename).toBe('salon.jpg');
  });

  it('refuse un contenu incohérent, vide ou tronqué avant de le stocker', async () => {
    const { service, uploadFile } = buildService();
    for (const data of [
      file('a.png', 'image/png', Buffer.from('<html>')),
      file('a.jpg', 'image/jpeg', Buffer.alloc(0)),
      file('a.mp4', 'video/mp4', Buffer.from('00000010667479706d703432', 'hex')),
      file('a.pdf', 'application/pdf', Buffer.from('RIFF0000WEBP')),
      file('a.txt', 'constructor'),
    ]) {
      await expect(service.uploadFile(data)).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(uploadFile).not.toHaveBeenCalled();
  });

  it('reconnaît les en-têtes PDF, WebP, HEIC et MP4', async () => {
    const { service, uploadFile } = buildService();
    await service.uploadFile(file('a.pdf', 'application/pdf', Buffer.from('%PDF-1.7')));
    await service.uploadFile(file('a.webp', 'image/webp', Buffer.from('RIFF0000WEBP')));
    await service.uploadFile(file('a.heic', 'image/heic', Buffer.from('00000014667479706d6966310000000068656963', 'hex')));
    await service.uploadFile(file('a.mp4', 'video/mp4', Buffer.from('00000010667479706d70343200000000', 'hex')));
    expect(uploadFile).toHaveBeenCalledTimes(4);
  });

  it('refuse un type non autorisé', async () => {
    const { service, uploadFile } = buildService();
    await expect(service.uploadFile(file('page.html', 'text/html'))).rejects.toBeInstanceOf(BadRequestException);
    expect(uploadFile).not.toHaveBeenCalled();
  });
});

describe('StorageController — envoi de fichier', () => {
  it('n\'est plus public et reste réservé aux comptes qui publient des annonces', () => {
    const handler = StorageController.prototype.uploadFile;
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, handler)).toBeUndefined();
    expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN]);
  });

  it('laisse la lecture des photos publique', () => {
    expect(Reflect.getMetadata(IS_PUBLIC_KEY, StorageController.prototype.serveLocalFile)).toBe(true);
  });
});
