export interface UploadFileParams {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  folder?: string;
}

export interface UploadFileResult {
  url: string;
  key: string;
  sizeBytes: number;
  mimeType: string;
  filename: string;
}

export interface StorageProvider {
  uploadFile(params: UploadFileParams): Promise<UploadFileResult>;
  getPresignedUploadUrl?(filename: string, mimeType: string): Promise<{ uploadUrl: string; fileUrl: string; key: string }>;
  deleteFile(key: string): Promise<void>;
}
