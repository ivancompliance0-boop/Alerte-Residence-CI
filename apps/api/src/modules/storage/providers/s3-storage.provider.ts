import { Injectable, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as path from 'path';
import { StorageProvider, UploadFileParams, UploadFileResult } from '../storage-provider.interface';

@Injectable()
export class S3StorageProvider implements StorageProvider {
  private readonly logger = new Logger(S3StorageProvider.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor() {
    this.bucket = process.env.S3_BUCKET || 'alerte-attachments';
    this.publicBaseUrl = process.env.S3_PUBLIC_BASE_URL || 'http://localhost:9000/alerte-attachments';

    this.s3 = new S3Client({
      endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
      region: process.env.S3_REGION || 'us-east-1',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || 'minioadmin',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'minioadmin',
      },
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
    });
  }

  async uploadFile(params: UploadFileParams): Promise<UploadFileResult> {
    const ext = path.extname(params.filename);
    const key = `reports/${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: params.buffer,
        ContentType: params.mimeType,
      }),
    );

    const url = `${this.publicBaseUrl}/${key}`;

    return {
      url,
      key,
      sizeBytes: params.sizeBytes,
      mimeType: params.mimeType,
      filename: params.filename,
    };
  }

  async getPresignedUploadUrl(filename: string, mimeType: string): Promise<{ uploadUrl: string; fileUrl: string; key: string }> {
    const ext = path.extname(filename);
    const key = `reports/${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: mimeType,
    });

    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 900 }); // 15 min
    const fileUrl = `${this.publicBaseUrl}/${key}`;

    return { uploadUrl, fileUrl, key };
  }

  async deleteFile(key: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }
}
