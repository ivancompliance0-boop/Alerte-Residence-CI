'use client';

import React from 'react';
import { SyncStatus } from '@alerte-residence/shared';
import { CheckCircle2, Clock, RefreshCw, AlertCircle, FileEdit } from 'lucide-react';
import { cn } from '../lib/utils';

interface SyncStatusBadgeProps {
  status?: SyncStatus;
  className?: string;
}

export function SyncStatusBadge({ status, className }: SyncStatusBadgeProps) {
  if (!status) return null;

  switch (status) {
    case SyncStatus.SYNCED:
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
            className,
          )}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Synchronisé
        </span>
      );

    case SyncStatus.SYNCING:
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800 animate-pulse',
            className,
          )}
        >
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Synchronisation...
        </span>
      );

    case SyncStatus.PENDING_SYNC:
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
            className,
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          En attente de réseau
        </span>
      );

    case SyncStatus.LOCAL_DRAFT:
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
            className,
          )}
        >
          <FileEdit className="w-3.5 h-3.5" />
          Brouillon local
        </span>
      );

    case SyncStatus.FAILED:
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
            className,
          )}
        >
          <AlertCircle className="w-3.5 h-3.5" />
          Échec de synchro
        </span>
      );

    default:
      return null;
  }
}
