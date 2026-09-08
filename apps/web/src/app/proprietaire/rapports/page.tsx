'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Loader2, Sparkles, TrendingUp, CalendarRange } from 'lucide-react';
import { RequireAuth } from '../../../components/RequireAuth';
import { apiRequest } from '../../../lib/auth/api';
import { formatCfa, formatDateOnlyFr } from '../../../lib/utils';
import { UserRole } from '@alerte-residence/shared';

function RapportsContent() {
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notEligible, setNotEligible] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const load = () => {
    setIsLoading(true);
    apiRequest('/tracking-reports')
      .then((data) => {
        setReports(data || []);
        setNotEligible(null);
      })
      .catch((err) => setNotEligible(err.message || 'Fonctionnalité indisponible.'))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      await apiRequest('/tracking-reports/generate', { method: 'POST' });
      load();
    } catch (err: any) {
      setNotEligible(err.message || 'Fonctionnalité indisponible.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">Rapports de suivi</h1>
            <p className="text-xs text-slate-500">Génération automatisée hebdomadaire — formule Pro Golden</p>
          </div>
        </div>
        {!notEligible && (
          <button type="button" onClick={handleGenerate} disabled={isGenerating} className="btn-accent">
            <Sparkles className="w-4 h-4" />
            {isGenerating ? 'Génération...' : 'Générer maintenant'}
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      ) : notEligible ? (
        <div className="glass-card p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">{notEligible}</p>
        </div>
      ) : reports.length === 0 ? (
        <div className="glass-card p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">Aucun rapport généré pour le moment.</p>
          <button type="button" onClick={handleGenerate} disabled={isGenerating} className="btn-primary inline-flex">
            <Sparkles className="w-4 h-4" />
            Générer mon premier rapport
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {reports.map((r) => (
            <div key={r.id} className="glass-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <CalendarRange className="w-3.5 h-3.5" />
                  {formatDateOnlyFr(r.periodStart)} → {formatDateOnlyFr(r.periodEnd)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="text-lg font-black text-slate-900">{r.totalBookings}</p>
                  <p className="text-[10px] text-slate-500">Réservations</p>
                </div>
                <div>
                  <p className="text-lg font-black text-brand-600">{formatCfa(r.totalRevenueCfa)}</p>
                  <p className="text-[10px] text-slate-500">Revenus</p>
                </div>
                <div>
                  <p className="text-lg font-black text-slate-900 flex items-center justify-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-brand-600" />
                    {r.occupancyRate}%
                  </p>
                  <p className="text-[10px] text-slate-500">Occupation</p>
                </div>
              </div>
              {r.byProperty?.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-1.5">
                  {r.byProperty.map((p: any) => (
                    <div key={p.propertyId} className="flex items-center justify-between text-xs text-slate-600">
                      <span className="truncate">{p.title}</span>
                      <span className="font-bold text-slate-800 shrink-0 ml-2">{formatCfa(p.revenueCfa)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RapportsPage() {
  return (
    <RequireAuth allowedRoles={[UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN]}>
      <RapportsContent />
    </RequireAuth>
  );
}
