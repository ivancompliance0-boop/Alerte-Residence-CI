'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Users,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Wallet,
  Building2,
  BedDouble,
} from 'lucide-react';
import { apiRequest } from '../lib/auth/api';
import { formatCfa } from '../lib/utils';
import { CI_COMMUNES } from '@alerte-residence/shared';

export default function HomePage() {
  const router = useRouter();
  const [commune, setCommune] = useState('');
  const [guests, setGuests] = useState(2);
  const [featured, setFeatured] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiRequest('/properties?limit=6')
      .then((data) => setFeatured(data.items || []))
      .catch(() => setFeatured([]))
      .finally(() => setIsLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (commune) params.set('commune', commune);
    if (guests) params.set('guests', String(guests));
    router.push(`/recherche?${params.toString()}`);
  };

  const valueProps = [
    {
      icon: ShieldCheck,
      title: 'Disponibilité vérifiée',
      desc: 'Chaque annonce est vérifiée, sans mauvaise surprise à l\'arrivée.',
    },
    {
      icon: Wallet,
      title: 'Paiement sécurisé',
      desc: 'Wave, Orange Money, MTN MoMo, Moov Money ou carte bancaire.',
    },
    {
      icon: Building2,
      title: 'Propriétaires vérifiés',
      desc: 'Un Score de Confiance pour choisir votre hôte en toute sérénité.',
    },
  ];

  return (
    <div className="space-y-16">
      {/* Hero + Search */}
      <section className="text-center space-y-8 pt-6">
        <div className="space-y-4 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Marketplace de résidences meublées
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
            Trouvez, comparez et réservez<br className="hidden sm:block" /> votre séjour idéal en Côte d&apos;Ivoire
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Studios, appartements et villas meublés à Abidjan et partout en Côte d&apos;Ivoire, avec disponibilité vérifiée et paiement sécurisé.
          </p>
        </div>

        <form onSubmit={handleSearch} className="glass-panel max-w-2xl mx-auto p-3 sm:p-4 flex flex-col sm:flex-row items-stretch gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
            <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
            <select
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              className="w-full bg-transparent text-sm outline-none text-slate-800 dark:text-slate-200"
            >
              <option value="">Toutes les communes</option>
              {CI_COMMUNES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 sm:w-40">
            <Users className="w-4 h-4 text-brand-600 shrink-0" />
            <input
              type="number"
              min={1}
              max={20}
              value={guests}
              onChange={(e) => setGuests(parseInt(e.target.value, 10) || 1)}
              className="w-full bg-transparent text-sm outline-none text-slate-800 dark:text-slate-200"
            />
            <span className="text-xs text-slate-400 whitespace-nowrap">voyageur(s)</span>
          </div>

          <button type="submit" className="btn-accent px-6 py-2.5 justify-center">
            <Search className="w-4 h-4" />
            Rechercher
          </button>
        </form>
      </section>

      {/* Value Props */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
        {valueProps.map((v, i) => (
          <div key={i} className="glass-card p-5 text-center space-y-2">
            <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
              <v.icon className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">{v.title}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{v.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Properties */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Annonces à la une</h2>
          <Link href="/recherche" className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1">
            Voir tout <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="glass-card h-64 animate-pulse bg-slate-100 dark:bg-slate-900" />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-slate-500">
            Aucune annonce disponible pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((p) => (
              <Link
                key={p.id}
                href={`/logement/${p.id}`}
                className="glass-card overflow-hidden group hover:shadow-glow transition-all"
              >
                <div className="h-40 bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  {p.photos?.[0]?.url ? (
                    <img
                      src={p.photos[0].url}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BedDouble className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="w-3 h-3" />
                    {p.commune}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{p.title}</h3>
                  <p className="text-sm font-black text-brand-600 dark:text-brand-400">
                    {formatCfa(p.pricePerNightCfa)} <span className="text-[11px] font-medium text-slate-400">/ nuit</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
