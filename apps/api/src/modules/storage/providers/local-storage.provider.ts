import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { StorageProvider, UploadFileParams, UploadFileResult } from '../storage-provider.interface';

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  private readonly uploadDir: string;

  constructor() {
    this.uploadDir = path.resolve(process.env.STORAGE_LOCAL_DIR || './uploads');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async uploadFile(params: UploadFileParams): Promise<UploadFileResult> {
    const ext = path.extname(params.filename);
    const uniqueName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    const filePath = path.join(this.uploadDir, uniqueName);

    await fs.promises.writeFile(filePath, params.buffer);

    const apiBase = process.env.API_BASE_URL || 'http://localhost:3001';
    const url = `${apiBase}/storage/files/${uniqueName}`;

    return {
      url,
      key: uniqueName,
      sizeBytes: params.sizeBytes,
      mimeType: params.mimeType,
      filename: params.filename,
    };
  }

  async deleteFile(key: string): Promise<void> {
    const filePath = path.join(this.uploadDir, key);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath);
    }
  }
}
