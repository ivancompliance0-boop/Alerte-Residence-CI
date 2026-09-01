import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { SyncStatus, CategoryCode, ReportSeverity } from '@alerte-residence/shared';

export interface OutboxReport {
  clientId: string; // UUID v4 unique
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
  attachments: {
    dataUrl?: string; // Base64 pour aperçu / sauvegarde locale hors-ligne
    filename: string;
    mimeType: string;
    sizeBytes: number;
    remoteUrl?: string;
  }[];
  syncStatus: SyncStatus;
  retryCount: number;
  lastError?: string;
  createdAt: string;
}

interface AlerteResidenceDB extends DBSchema {
  outbox: {
    key: string;
    value: OutboxReport;
    indexes: { 'by-status': SyncStatus; 'by-created': string };
  };
  cachedReports: {
    key: string;
    value: any;
    indexes: { 'by-date': string };
  };
  cachedCategories: {
    key: string;
    value: any;
  };
}

const DB_NAME = 'alerte_residence_db_v1';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<AlerteResidenceDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<AlerteResidenceDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AlerteResidenceDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Table outbox pour la file d'attente hors-ligne
        if (!db.objectStoreNames.contains('outbox')) {
          const outboxStore = db.createObjectStore('outbox', { keyPath: 'clientId' });
          outboxStore.createIndex('by-status', 'syncStatus');
          outboxStore.createIndex('by-created', 'createdAt');
        }

        // Table cachedReports pour consultation hors-ligne des signalements
        if (!db.objectStoreNames.contains('cachedReports')) {
          const reportsStore = db.createObjectStore('cachedReports', { keyPath: 'id' });
          reportsStore.createIndex('by-date', 'submittedAt');
        }

        // Table cachedCategories
        if (!db.objectStoreNames.contains('cachedCategories')) {
          db.createObjectStore('cachedCategories', { keyPath: 'code' });
        }
      },
    });
  }
  return dbPromise;
}
