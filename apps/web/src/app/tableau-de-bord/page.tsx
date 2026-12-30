'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  TrendingUp,
  Building2,
  CalendarCheck,
  Wallet,
  Download,
  RefreshCw,
} from 'lucide-react';
import { RequireAuth } from '../../components/RequireAuth';
import { apiRequest } from '../../lib/auth/api';
import { formatCfa } from '../../lib/utils';
import { UserRole, DashboardSummary } from '@alerte-residence/shared';

function TableauDeBordContent() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [communeFilter, setCommuneFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const loadSummary = async () => {
    setIsLoading(true);
    try {
      const url = communeFilter ? `/dashboards/summary?commune=${encodeURIComponent(communeFilter)}` : '/dashboards/summary';
      const data = await apiRequest<DashboardSummary>(url);
      setSummary(data);
      setLoadError(null);
    } catch (e: any) {
      // Formule insuffisante ou panne : on l'explique au lieu de laisser la page vide
      setSummary(null);
      setLoadError(e?.message || 'Le tableau de bord est indisponible pour le moment.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [communeFilter]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const token = localStorage.getItem('ar_access_token');
      const base = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';
      const url = `${base}/dashboards/export?format=csv${communeFilter ? `&commune=${encodeURIComponent(communeFilter)}` : ''}`;

      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.ok && typeof window !== 'undefined') {
        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `alerte-residence-reservations-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (e) {
      console.error('Export failed:', e);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 sm:pb-6 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Tableau de bord</h1>
            <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-1.5">Revenus, occupation et activité de vos annonces</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={communeFilter}
            onChange={(e) => setCommuneFilter(e.target.value)}
            placeholder="Filtrer par commune"
            className="input-field !py-2 !text-xs w-40"
          />
          <button type="button" onClick={loadSummary} className="btn-secondary !py-2 !px-3">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button type="button" onClick={handleExportCsv} disabled={isExporting} className="btn-primary !py-2 !px-3">
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loadError && !isLoading ? (
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card p-8 sm:p-12 text-center space-y-4 max-w-2xl mx-auto">
          <span className="w-12 h-12 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center mx-auto">
            <BarChart3 className="w-5 h-5" strokeWidth={1.75} aria-hidden />
          </span>
          <p className="text-[15px] text-slate-700 leading-relaxed">{loadError}</p>
          <Link href="/abonnement" className="btn-primary rounded-full px-6">
            Voir les formules
          </Link>
        </div>
      ) : isLoading || !summary ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass-card h-24 animate-pulse bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Building2} label="Annonces publiées" value={`${summary.publishedProperties} / ${summary.totalProperties}`} />
            <StatCard icon={CalendarCheck} label="Réservations confirmées" value={String(summary.confirmedBookings)} />
            <StatCard icon={TrendingUp} label="Taux d'occupation (30j)" value={`${summary.occupancyRate}%`} />
            <StatCard icon={Wallet} label="Revenus encaissés" value={formatCfa(summary.totalRevenueCfa)} accent />
          </div>

          <div className="glass-card p-6 space-y-4">
            <h2 className="text-lg sm:text-xl text-slate-900 dark:text-white">Réservations par commune</h2>
            {Object.keys(summary.byCommune).length === 0 ? (
              <p className="text-xs text-slate-500">Aucune donnée disponible.</p>
            ) : (
              <div className="space-y-2">
                {Object.entries(summary.byCommune).map(([commune, count]) => (
                  <div key={commune} className="flex items-center gap-3">
                    <span className="w-24 text-xs text-slate-600 dark:text-slate-400 shrink-0">{commune}</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-brand-500"
                        style={{ width: `${Math.min(100, (count / summary.totalBookings) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white w-6 text-right">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-6 space-y-4">
            <h2 className="text-lg sm:text-xl text-slate-900 dark:text-white">Activité des 7 derniers jours</h2>
            <div className="flex items-end gap-2 h-32">
              {summary.recentTrends.map((t) => {
                const maxBookings = Math.max(...summary.recentTrends.map((x) => x.bookings), 1);
                return (
                  <div key={t.date} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full bg-brand-500/80 rounded-t-md"
                      style={{ height: `${(t.bookings / maxBookings) * 100}%`, minHeight: t.bookings > 0 ? '4px' : '0' }}
                    />
                    <span className="text-[9px] text-slate-400">{t.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string; accent?: boolean }) {
  return (
    <div className="glass-card p-4 space-y-2">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-lg font-semibold text-slate-900 dark:text-white">{value}</p>
      <p className="text-[11px] text-slate-500">{label}</p>
    </div>
  );
}

export default function TableauDeBordPage() {
  return (
    <RequireAuth allowedRoles={[UserRole.OWNER, UserRole.AGENCY_STAFF]}>
      <TableauDeBordContent />
    </RequireAuth>
  );
}
