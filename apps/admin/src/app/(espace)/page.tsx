'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatCfa, formatDate } from '../../lib/format';
import { PageHeader, Loading, ErrorBox } from '../../components/ui';

interface ProductMetrics {
  totalUsers: number;
  totalProperties: number;
  publishedProperties: number;
  publicationRatePercent: number;
  totalBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  conversionRatePercent: number;
  activeSubscriptions: number;
  totalRevenueCfa: number;
  generatedAt: string;
}

export default function VueEnsemblePage() {
  const [metrics, setMetrics] = useState<ProductMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<ProductMetrics>('/metrics/product')
      .then(setMetrics)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!metrics) return <Loading />;

  const tiles = [
    { label: 'Comptes inscrits', value: metrics.totalUsers.toLocaleString('fr-FR') },
    { label: 'Annonces publiées', value: `${metrics.publishedProperties} / ${metrics.totalProperties}`, hint: `${metrics.publicationRatePercent} % publiées` },
    { label: 'Réservations', value: metrics.totalBookings.toLocaleString('fr-FR'), hint: `${metrics.conversionRatePercent} % confirmées ou terminées` },
    { label: 'Abonnements actifs', value: metrics.activeSubscriptions.toLocaleString('fr-FR') },
    { label: 'Encaissements validés', value: formatCfa(metrics.totalRevenueCfa) },
  ];

  return (
    <>
      <PageHeader title="Vue d'ensemble" subtitle={`Données au ${formatDate(metrics.generatedAt)}`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tiles.map((t) => (
          <div key={t.label} className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t.label}</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{t.value}</p>
            {t.hint && <p className="text-xs text-slate-500 mt-1">{t.hint}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
