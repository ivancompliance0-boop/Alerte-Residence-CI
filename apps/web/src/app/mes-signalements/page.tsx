'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ListFilter,
  Search,
  RefreshCw,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  MapPin,
  Calendar,
} from 'lucide-react';
import { apiRequest } from '../../lib/auth/api';
import { getOutboxItems, OutboxReport } from '../../lib/offline/outbox';
import { triggerSync } from '../../lib/offline/sync';
import { ReportStatusBadge } from '../../components/ReportStatusBadge';
import { SyncStatusBadge } from '../../components/SyncStatusBadge';
import { formatDateFr } from '../../lib/utils';
import { ReportStatus, SyncStatus } from '@alerte-residence/shared';

export default function MesSignalementsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [outboxItems, setOutboxItems] = useState<OutboxReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async () => {
    setIsRefreshing(true);

    // 1. Charger les signalements locaux IndexedDB (outbox)
    try {
      const localItems = await getOutboxItems();
      setOutboxItems(localItems);
    } catch (e) {
      console.warn('Could not read IndexedDB outbox:', e);
    }

    // 2. Charger les signalements depuis l'API
    try {
      const data = await apiRequest('/reports?limit=50');
      setReports(data.items || []);
    } catch (e) {
      console.warn('Could not fetch remote reports:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleManualSync = async () => {
    await triggerSync();
    await loadData();
  };

  // Filtrage combiné (Outbox locale + Signalements distants)
  const combinedReports = [
    // Signalements locaux non encore synchronisés en tête de liste
    ...outboxItems
      .filter((o) => o.syncStatus !== SyncStatus.SYNCED)
      .map((o) => ({
        id: o.clientId,
        title: o.title,
        description: o.description,
        category: o.category,
        severity: o.severity,
        status: ReportStatus.SUBMITTED,
        commune: o.commune,
        residenceName: o.residenceName,
        submittedAt: o.createdAt,
        syncStatus: o.syncStatus,
        isLocalOnly: true,
      })),
    ...reports.map((r) => ({
      ...r,
      syncStatus: SyncStatus.SYNCED,
      isLocalOnly: false,
    })),
  ];

  const filteredReports = combinedReports.filter((r) => {
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.commune && r.commune.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
            Espace Citoyen &amp; Résident
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Suivi de mes signalements
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleManualSync}
            disabled={isRefreshing}
            className="btn-secondary"
            title="Rafraîchir et synchroniser"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>

          <Link href="/signaler" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Nouveau signalement
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par titre, commune..."
            className="input-field pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {[
            { id: 'all', label: 'Tous' },
            { id: ReportStatus.SUBMITTED, label: 'Déposés' },
            { id: ReportStatus.TRIAGING, label: 'En cours de tri' },
            { id: ReportStatus.IN_PROGRESS, label: 'En traitement' },
            { id: ReportStatus.RESOLVED, label: 'Résolus' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                statusFilter === f.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reports List */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-900/60" />
          ))}
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="glass-panel p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
            <ListFilter className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            Aucun signalement trouvé
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Vous n&apos;avez aucun signalement correspondant à ce filtre. Vous pouvez en créer un nouveau en quelques clics.
          </p>
          <Link href="/signaler" className="btn-primary">
            Créer un signalement
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="glass-card p-5 space-y-3 hover:border-brand-500/40 transition-all group"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wide">
                      {report.commune || 'Abidjan'}
                    </span>
                    {report.residenceName && (
                      <span className="text-[11px] text-slate-500">
                        • {report.residenceName}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors">
                    {report.title}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <SyncStatusBadge status={report.syncStatus} />
                  <ReportStatusBadge status={report.status} />
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                {report.description}
              </p>

              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDateFr(report.submittedAt)}
                  </span>
                  {report.assignedOrganization && (
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Affecté à : {report.assignedOrganization.name}
                    </span>
                  )}
                </div>

                {!report.isLocalOnly && (
                  <Link
                    href={`/signalement/${report.id}`}
                    className="inline-flex items-center gap-1 font-bold text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    Voir l&apos;historique complet
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
