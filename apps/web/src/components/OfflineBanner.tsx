'use client';

import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { subscribeToSync, triggerSync } from '../lib/offline/sync';
import { getPendingOutboxItems } from '../lib/offline/outbox';

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initialiser le compteur d'attente
    getPendingOutboxItems().then((items) => setPendingCount(items.length));

    const unsubscribe = subscribeToSync((state) => {
      setIsSyncing(state.isSyncing);
      setPendingCount(state.pendingCount);
      if (state.lastSyncedItem) {
        setJustSynced(true);
        setTimeout(() => setJustSynced(false), 4000);
      }
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, []);

  if (isOnline && pendingCount === 0 && !isSyncing && !justSynced) {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md text-white border-b border-slate-700/50 px-4 py-2 text-xs md:text-sm font-medium transition-all shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {!isOnline ? (
            <>
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
              </span>
              <WifiOff className="w-4 h-4 text-rose-400" />
              <span>
                <strong>Mode hors-ligne actif.</strong> Vos signalements sont enregistrés localement sur cet appareil.
              </span>
            </>
          ) : isSyncing ? (
            <>
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
              <span>Synchronisation automatique des signalements en cours ({pendingCount} restant)...</span>
            </>
          ) : justSynced ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-300">Vos signalements hors-ligne ont été synchronisés avec succès !</span>
            </>
          ) : (
            <>
              <span className="flex h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span>{pendingCount} signalement(s) en attente d&apos;envoi.</span>
            </>
          )}
        </div>

        {isOnline && pendingCount > 0 && !isSyncing && (
          <button
            onClick={() => triggerSync()}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-brand-600 hover:bg-brand-500 text-white text-xs transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Synchroniser maintenant
          </button>
        )}
      </div>
    </div>
  );
}
