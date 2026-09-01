'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  Filter,
  RefreshCw,
  Building,
  ShieldAlert,
  Printer,
  Sparkles,
} from 'lucide-react';
import { RequireAuth } from '../../components/RequireAuth';
import { apiRequest } from '../../lib/auth/api';
import { useAuth } from '../../lib/auth/context';
import { UserRole, DashboardSummary } from '@alerte-residence/shared';

export default function TableauDeBordPage() {
  const { user, isPremiumOrOrg } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [communeFilter, setCommuneFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const loadSummary = async () => {
    setIsLoading(true);
    try {
      const url = communeFilter ? `/dashboards/summary?commune=${encodeURIComponent(communeFilter)}` : '/dashboards/summary';
      const data = await apiRequest<DashboardSummary>(url);
      setSummary(data);
    } catch (e) {
      console.error('Failed to load dashboard summary:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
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
        a.download = `rapport-alerte-residence-${new Date().toISOString().slice(0, 10)}.csv`;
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
    <RequireAuth allowedRoles={[UserRole.ORG_MEMBER, UserRole.ADMIN, UserRole.MODERATOR, UserRole.CITIZEN]}>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
                Espace Décisionnel &amp; Syndic
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-100 text-brand-800 dark:bg-brand-950 dark:text-brand-300">
                PRO
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Tableau de bord de performance &amp; incidents
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCsv}
              disabled={isExporting}
              className="btn-secondary text-xs"
            >
              <Download className="w-4 h-4" />
              {isExporting ? 'Export en cours...' : 'Exporter CSV'}
            </button>
            <button
              onClick={() => window.print()}
              className="btn-secondary text-xs hidden sm:inline-flex"
            >
              <Printer className="w-4 h-4" />
              Imprimer
            </button>
            <button onClick={loadSummary} className="btn-secondary text-xs">
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Commune Filter Selector */}
        <div className="glass-card p-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-brand-600" />
            Filtrer par commune :
          </span>
          {['', 'Cocody', 'Plateau', 'Marcory', 'Yopougon', 'Treichville', 'Grand-Bassam'].map((comm) => (
            <button
              key={comm}
              onClick={() => setCommuneFilter(comm)}
              className={`px-3 py-1.5 rounded-xl font-semibold border transition-all ${
                communeFilter === comm
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
              }`}
            >
              {comm || 'Toutes les communes'}
            </button>
          ))}
        </div>

        {/* 4 Main KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 space-y-1.5 border-l-4 border-l-brand-500">
            <span className="text-xs font-bold text-slate-500">Total des Alertes Reçues</span>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                {summary?.totalReports || 0}
              </span>
              <ShieldAlert className="w-6 h-6 text-brand-500" />
            </div>
            <p className="text-[11px] text-slate-500">
              {summary?.pendingReports || 0} en attente de traitement
            </p>
          </div>

          <div className="glass-card p-5 space-y-1.5 border-l-4 border-l-emerald-500">
            <span className="text-xs font-bold text-slate-500">Incidents Résolus</span>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                {summary?.resolvedReports || 0}
              </span>
              <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            </div>
            <p className="text-[11px] text-slate-500">
              Taux de succès : {summary?.totalReports ? Math.round(((summary.resolvedReports || 0) / summary.totalReports) * 100) : 0}%
            </p>
          </div>

          <div className="glass-card p-5 space-y-1.5 border-l-4 border-l-cyan-500">
            <span className="text-xs font-bold text-slate-500">Délai Moyen de Résolution</span>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                {summary?.averageResolutionTimeHours || 0} h
              </span>
              <Clock className="w-6 h-6 text-cyan-500" />
            </div>
            <p className="text-[11px] text-slate-500">Temps moyen d&apos;intervention validée</p>
          </div>

          <div className="glass-card p-5 space-y-1.5 border-l-4 border-l-amber-500">
            <span className="text-xs font-bold text-slate-500">Conformité aux Engagements SLA</span>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">
                {summary?.slaComplianceRate || 100}%
              </span>
              <TrendingUp className="w-6 h-6 text-amber-500" />
            </div>
            <p className="text-[11px] text-slate-500">Résolus dans le délai contractuel</p>
          </div>
        </div>

        {/* Charts and Distributions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Par Catégorie */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-brand-600" />
              Répartition par catégorie d&apos;incident
            </h2>

            <div className="space-y-2.5">
              {summary?.byCategory && Object.keys(summary.byCategory).length > 0 ? (
                Object.entries(summary.byCategory).map(([cat, count]) => {
                  const percent = summary.totalReports > 0 ? Math.round((count / summary.totalReports) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span className="capitalize">{cat.replace(/_/g, ' ')}</span>
                        <span className="text-slate-500">
                          {count} ({percent}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center">Aucune donnée disponible.</p>
              )}
            </div>
          </div>

          {/* Par Gravité */}
          <div className="glass-card p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500" />
              Répartition par niveau de gravité
            </h2>

            <div className="space-y-3">
              {[
                { key: 'critical', label: 'Critique (Urgence Vitale / Danger)', color: 'bg-rose-500' },
                { key: 'high', label: 'Élevé (Impact Majeur)', color: 'bg-orange-500' },
                { key: 'medium', label: 'Moyen (Gêne Standard)', color: 'bg-amber-500' },
                { key: 'low', label: 'Faible (Impact Mineur)', color: 'bg-blue-500' },
              ].map((s) => {
                const count = summary?.bySeverity?.[s.key] || 0;
                const percent = summary?.totalReports ? Math.round((count / summary.totalReports) * 100) : 0;
                return (
                  <div key={s.key} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{s.label}</span>
                      <span className="text-slate-500">
                        {count} cas ({percent}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${s.color}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 7 Days Trend */}
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-500" />
            Évolution des signalements sur les 7 derniers jours
          </h2>

          <div className="grid grid-cols-7 gap-2 pt-2">
            {(summary?.recentTrends || []).map((t, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-center space-y-1.5 border border-slate-200 dark:border-slate-800">
                <span className="block text-[10px] font-bold text-slate-500">
                  {new Date(t.date).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit' })}
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white font-mono">
                    {t.submitted}
                  </div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    ✓ {t.resolved}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}
