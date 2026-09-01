import { getPendingOutboxItems, updateOutboxItemStatus, cacheReport, OutboxReport } from './outbox';
import { SyncStatus } from '@alerte-residence/shared';

export type SyncEventListener = (state: {
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedItem?: OutboxReport;
  error?: string;
}) => void;

const listeners: Set<SyncEventListener> = new Set();
let isSyncing = false;

export function subscribeToSync(listener: SyncEventListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notifyListeners(pendingCount: number, lastSyncedItem?: OutboxReport, error?: string) {
  listeners.forEach((listener) => {
    listener({
      isSyncing,
      pendingCount,
      lastSyncedItem,
      error,
    });
  });
}

/**
 * Synchronise tous les signalements en attente de manière idempotente
 */
export async function triggerSync(apiBaseUrl?: string): Promise<{ synced: number; failed: number }> {
  if (typeof window === 'undefined' || !navigator.onLine || isSyncing) {
    return { synced: 0, failed: 0 };
  }

  isSyncing = true;
  const pendingItems = await getPendingOutboxItems();
  notifyListeners(pendingItems.length);

  const base = apiBaseUrl || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
  let synced = 0;
  let failed = 0;

  for (const item of pendingItems) {
    try {
      await updateOutboxItemStatus(item.clientId, SyncStatus.SYNCING);

      // 1. Téléverser les pièces jointes si nécessaire
      const uploadedAttachments: { url: string; filename: string; mimeType: string; sizeBytes: number }[] = [];

      for (const att of item.attachments) {
        if (att.remoteUrl) {
          uploadedAttachments.push({
            url: att.remoteUrl,
            filename: att.filename,
            mimeType: att.mimeType,
            sizeBytes: att.sizeBytes,
          });
        } else if (att.dataUrl) {
          // Convertir Base64 dataURL en Blob et envoyer
          try {
            const blob = await fetch(att.dataUrl).then((r) => r.blob());
            const formData = new FormData();
            formData.append('file', blob, att.filename);

            const uploadRes = await fetch(`${base}/storage/upload`, {
              method: 'POST',
              body: formData,
            });

            if (uploadRes.ok) {
              const uploadData = await uploadRes.json();
              uploadedAttachments.push({
                url: uploadData.url,
                filename: att.filename,
                mimeType: att.mimeType,
                sizeBytes: att.sizeBytes,
              });
            }
          } catch (uploadErr) {
            console.warn(`[SYNC] Failed to upload attachment ${att.filename}:`, uploadErr);
          }
        }
      }

      // 2. Envoyer le signalement avec clé d'idempotence
      const token = localStorage.getItem('ar_access_token');
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Idempotency-Key': item.clientId,
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const payload = {
        clientId: item.clientId,
        title: item.title,
        description: item.description,
        category: item.category,
        severity: item.severity,
        location: item.location,
        addressDetails: item.addressDetails,
        commune: item.commune,
        residenceName: item.residenceName,
        attachments: uploadedAttachments,
      };

      const response = await fetch(`${base}/reports`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const createdReport = await response.json();
      await cacheReport(createdReport);
      await updateOutboxItemStatus(item.clientId, SyncStatus.SYNCED);

      synced++;
      notifyListeners(pendingItems.length - synced, item);
    } catch (err: any) {
      failed++;
      console.error(`[SYNC] Error syncing item ${item.clientId}:`, err);
      await updateOutboxItemStatus(item.clientId, SyncStatus.FAILED, err.message);
      notifyListeners(pendingItems.length - synced, undefined, err.message);
    }
  }

  isSyncing = false;
  const remaining = await getPendingOutboxItems();
  notifyListeners(remaining.length);

  return { synced, failed };
}

// Initialiser les écouteurs réseau et intervalles en mode client
export function initOfflineSync(apiBaseUrl?: string) {
  if (typeof window === 'undefined') return;

  // Déclenchement au retour de la connexion réseau
  window.addEventListener('online', () => {
    console.log('[SYNC] Network online. Triggering synchronization...');
    triggerSync(apiBaseUrl);
  });

  // Déclenchement périodique toutes les 30 secondes
  setInterval(() => {
    if (navigator.onLine && !isSyncing) {
      triggerSync(apiBaseUrl);
    }
  }, 30000);

  // Écoute des messages du Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'TRIGGER_SYNC') {
        triggerSync(apiBaseUrl);
      }
    });
  }

  // Premier déclenchement au chargement
  setTimeout(() => {
    if (navigator.onLine) {
      triggerSync(apiBaseUrl);
    }
  }, 2000);
}
