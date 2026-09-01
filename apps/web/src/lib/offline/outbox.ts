import { v4 as uuidv4 } from 'uuid';
import { getDb, OutboxReport } from './db';
import { SyncStatus, CategoryCode, ReportSeverity } from '@alerte-residence/shared';

export type { OutboxReport };

export async function saveToOutbox(reportData: {
  title: string;
  description: string;
  category: CategoryCode;
  severity: ReportSeverity;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
    commune?: string;
    neighborhood?: string;
  };
  addressDetails?: string;
  commune: string;
  residenceName?: string;
  attachments?: {
    dataUrl?: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    remoteUrl?: string;
  }[];
  isDraft?: boolean;
}): Promise<OutboxReport> {
  const db = await getDb();
  const clientId = uuidv4();

  const outboxItem: OutboxReport = {
    clientId,
    title: reportData.title,
    description: reportData.description,
    category: reportData.category,
    severity: reportData.severity,
    location: reportData.location,
    addressDetails: reportData.addressDetails,
    commune: reportData.commune,
    residenceName: reportData.residenceName,
    attachments: reportData.attachments || [],
    syncStatus: reportData.isDraft ? SyncStatus.LOCAL_DRAFT : SyncStatus.PENDING_SYNC,
    retryCount: 0,
    createdAt: new Date().toISOString(),
  };

  await db.put('outbox', outboxItem);
  return outboxItem;
}

export async function getOutboxItems(): Promise<OutboxReport[]> {
  const db = await getDb();
  return db.getAllFromIndex('outbox', 'by-created');
}

export async function getPendingOutboxItems(): Promise<OutboxReport[]> {
  const db = await getDb();
  return db.getAllFromIndex('outbox', 'by-status', SyncStatus.PENDING_SYNC);
}

export async function updateOutboxItemStatus(
  clientId: string,
  status: SyncStatus,
  error?: string,
): Promise<void> {
  const db = await getDb();
  const item = await db.get('outbox', clientId);
  if (item) {
    item.syncStatus = status;
    if (error) {
      item.lastError = error;
      item.retryCount += 1;
    }
    await db.put('outbox', item);
  }
}

export async function removeOutboxItem(clientId: string): Promise<void> {
  const db = await getDb();
  await db.delete('outbox', clientId);
}

export async function cacheReport(report: any): Promise<void> {
  const db = await getDb();
  await db.put('cachedReports', report);
}

export async function getCachedReports(): Promise<any[]> {
  const db = await getDb();
  return db.getAllFromIndex('cachedReports', 'by-date');
}
