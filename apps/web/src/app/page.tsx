'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  MapPin,
  WifiOff,
  Zap,
  Droplets,
  Building,
  Cone,
  Trash2,
  Volume2,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  BarChart3,
  Clock,
  Radio,
} from 'lucide-react';
import { apiRequest } from '../lib/auth/api';
import { ReportStatusBadge } from '../components/ReportStatusBadge';
import { formatDateFr } from '../lib/utils';

export default function HomePage() {
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);

  useEffect(() => {
    apiRequest('/reports?limit=4')
      .then((data) => {
        setRecentReports(data.items || []);
      })
      .catch(() => {
        setRecentReports([]);
      })
      .finally(() => {
        setIsLoadingReports(false);
      });
  }, []);

  const categories = [
    {
      icon: Droplets,
      title: 'Eau & Assainissement',
      desc: 'Tuyaux crevés, coupures d\'eau, égouts bouchés, fuites voirie.',
      color: 'from-blue-500/20 to-cyan-500/10 text-blue-500 border-blue-500/30',
    },
    {
      icon: Zap,
      title: 'Électricité & Éclairage',
      desc: 'Câbles à terre, lampadaires défaillants, coupures de secteur.',
      color: 'from-amber-500/20 to-yellow-500/10 text-amber-500 border-amber-500/30',
    },
    {
      icon: Building,
      title: 'Syndic & Copropriété',
      desc: 'Pannes d\'ascenseur, portail bloqué, infiltration d\'eau, toiture.',
      color: 'from-brand-500/20 to-emerald-500/10 text-brand-500 border-brand-500/30',
    },
    {
      icon: Cone,
      title: 'Voirie & Chaussée',
      desc: 'Nids-de-poule profonds, chaussée dégradée, trottoirs affaissés.',
      color: 'from-rose-500/20 to-orange-500/10 text-rose-500 border-rose-500/30',
    },
    {
      icon: Trash2,
      title: 'Ordures & Salubrité',
      desc: 'Bacs débordants, dépôts sauvages en zone résidentielle.',
      color: 'from-teal-500/20 to-green-500/10 text-teal-500 border-teal-500/30',
    },
    {
      icon: Volume2,
      title: 'Nuisances Sonores',
      desc: 'Bruit excessif répété, chantiers nocturnes hors horaires.',
      color: 'from-purple-500/20 to-indigo-500/10 text-purple-500 border-purple-500/30',
    },
  ];

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl p-8 sm:p-12 lg:p-16 bg-gradient-to-br from-slate-900 via-brand-950 to-slate-950 border border-brand-800/30 shadow-2xl text-white">
        {/* Glow ambient background effects */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-ivory-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30 backdrop-blur-md">
            <Radio className="w-3.5 h-3.5 text-brand-400 animate-pulse" />
            Plateforme Citoyenne &amp; Résidentielle Ivoirienne
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Signalez. Géolocalisez.{' '}
            <span className="bg-gradient-to-r from-brand-400 via-brand-300 to-ivory-300 bg-clip-text text-transparent">
              Faites Résoudre.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
            Alerte Résidence CI permet à chaque résident et citoyen de signaler les dysfonctionnements de son cadre de vie — avec photo et position GPS précise —{' '}
            <strong className="text-brand-300 font-semibold underline decoration-brand-500 underline-offset-4">
              même sans connexion internet
            </strong>
            . Votre alerte est sauvegardée localement puis synchronisée automatiquement.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              href="/signaler"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl text-sm font-extrabold text-slate-950 bg-gradient-to-r from-ivory-400 via-ivory-300 to-amber-300 hover:from-ivory-300 hover:to-amber-200 shadow-glow-amber transition-all active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-slate-900" />
              Déposer un signalement
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/mes-signalements"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold text-white bg-white/10 hover:bg-white/15 border border-white/20 backdrop-blur-md transition-all active:scale-95"
            >
              Suivre mes alertes
            </Link>
          </div>

          {/* Quick Offline Promise Pill */}
          <div className="pt-4 flex items-center gap-4 text-xs text-slate-400 border-t border-white/10">
            <span className="flex items-center gap-1.5">
              <WifiOff className="w-3.5 h-3.5 text-brand-400" />
              Mode hors-ligne garanti
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-brand-400" />
              Zéro doublon garanti (idempotence)
            </span>
          </div>
        </div>
      </section>

      {/* KPI Stats Counter Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            value: '100%',
            label: 'Fonctionnement Hors-Ligne',
            sub: 'PWA IndexedDB + Service Worker',
            icon: WifiOff,
          },
          {
            value: '< 4h',
            label: 'Délai SLA Urgences Critiques',
            sub: 'Escalade automatique modérateur',
            icon: Clock,
          },
          {
            value: '75 m',
            label: 'Détection Doublons PostGIS',
            sub: 'Calcul spatial ST_DWithin',
            icon: MapPin,
          },
          {
            value: '5 Opérateurs',
            label: 'Paiements UEMOA Intégrés',
            sub: 'Wave, Orange, MTN, Moov, Carte',
            icon: BarChart3,
          },
        ].map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="glass-card p-5 space-y-2 hover:border-brand-500/40 hover:shadow-glow transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono">
                  {stat.value}
                </span>
                <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
              </div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{stat.label}</p>
              <p className="text-[11px] text-slate-500">{stat.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Categories Grid */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Champs d&apos;intervention
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Quels incidents pouvez-vous signaler ?
            </h2>
          </div>
          <Link
            href="/signaler"
            className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
          >
            Faire un signalement maintenant &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat, i) => {
            const Icon = cat.icon;
            return (
              <div
                key={i}
                className="glass-card p-6 space-y-3 hover:scale-[1.01] transition-all group"
              >
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${cat.color} flex items-center justify-center border shadow-sm group-hover:scale-110 transition-transform`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{cat.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {cat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Recent Reports Section */}
      <section className="glass-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Flux en direct
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Derniers signalements traités
            </h2>
          </div>
          <Link
            href="/mes-signalements"
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          >
            Voir tous les signalements
          </Link>
        </div>

        {isLoadingReports ? (
          <div className="grid sm:grid-cols-2 gap-4 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800/60" />
            ))}
          </div>
        ) : recentReports.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-sm text-slate-500">Aucun signalement disponible pour l&apos;instant.</p>
            <Link href="/signaler" className="btn-primary">
              Déposer le premier signalement
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentReports.map((report) => (
              <Link
                key={report.id}
                href={`/signalement/${report.id}`}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800/80 transition-all space-y-3 block group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wide">
                      {report.commune || 'Abidjan'}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">
                      {report.title}
                    </h3>
                  </div>
                  <ReportStatusBadge status={report.status} />
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {report.description}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                  <span>{formatDateFr(report.submittedAt)}</span>
                  {report.assignedOrganization && (
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      🏢 {report.assignedOrganization.name}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3 Pillars / Personas */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 space-y-3 border-t-4 border-t-brand-500">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Pour les Citoyens &amp; Résidents</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Dépôt immédiat sans contrainte réseau, photo avec géolocalisation, suivi transparent jusqu&apos;à la réparation et notifications in-app.
          </p>
          <Link href="/signaler" className="inline-block text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline">
            Déposer une alerte &rarr;
          </Link>
        </div>

        <div className="glass-card p-6 space-y-3 border-t-4 border-t-ivory-500">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Pour les Syndics &amp; Gestionnaires</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Centralisation des réclamations de copropriété, qualification automatique, détection des doublons et affectation aux prestataires.
          </p>
          <Link href="/abonnement" className="inline-block text-xs font-bold text-ivory-600 dark:text-ivory-400 hover:underline">
            Formule Syndic &amp; Résidence &rarr;
          </Link>
        </div>

        <div className="glass-card p-6 space-y-3 border-t-4 border-t-blue-500">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Pour les Mairies &amp; Entreprises</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Tableaux de bord analytiques, indicateurs de conformité SLA, cartographie des zones critiques et exports de rapports d&apos;activité.
          </p>
          <Link href="/tableau-de-bord" className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline">
            Accéder aux indicateurs &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
