'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Users,
  ShieldCheck,
  ArrowRight,
  Wallet,
  Building2,
  BedDouble,
  Star,
} from 'lucide-react';
import { apiRequest } from '../lib/auth/api';
import { formatCfa } from '../lib/utils';
import { useDictionary } from '../lib/i18n/context';
import { homeDictionary } from '../lib/i18n/dictionaries/home';
import { CI_COMMUNES } from '@alerte-residence/shared';

export default function HomePage() {
  const router = useRouter();
  const t = useDictionary(homeDictionary);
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
    { icon: ShieldCheck, ...t.valueProps[0] },
    { icon: Wallet, ...t.valueProps[1] },
    { icon: Building2, ...t.valueProps[2] },
  ];

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* Hero immersif + Recherche */}
      <section className="relative -mx-4 sm:-mx-6 lg:-mx-8 -mt-6 sm:-mt-8 overflow-hidden">
        {/* Calque de secours (toujours visible) + photo (une fois deposee dans public/hero-appartement.jpg) + voile sombre 50% */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700" />
        <div className="absolute inset-0 bg-[url('/hero-appartement.jpg')] bg-cover bg-center" />
        <div className="absolute inset-0 bg-slate-950/50" />

        <div className="relative z-10 text-center space-y-10 px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="space-y-6 max-w-2xl mx-auto">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight text-balance">
              {t.heroTitle1}<br className="hidden sm:block" /> {t.heroTitle2}
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-lg mx-auto">
              {t.heroSubtitle}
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
                <option value="">{t.allCommunes}</option>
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
              <span className="text-xs text-slate-400 whitespace-nowrap">{t.guests}</span>
            </div>

            <button type="submit" className="btn-accent px-6 py-2.5 justify-center">
              <Search className="w-4 h-4" />
              {t.search}
            </button>
          </form>
        </div>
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
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">{t.featuredTitle}</h2>
          <Link href="/recherche" className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1">
            {t.seeAll} <ArrowRight className="w-3.5 h-3.5" />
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
            {t.noListings}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featured.map((p) => (
              <Link
                key={p.id}
                href={`/logement/${p.id}`}
                className="glass-card overflow-hidden group hover:shadow-glow transition-all"
              >
                <div className="h-40 bg-slate-200 dark:bg-slate-800 overflow-hidden relative">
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
                  {p.isBoosted && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-ivory-500 text-slate-900">
                      <Star className="w-3 h-3" /> En vedette
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="w-3 h-3" />
                    {p.commune}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{p.title}</h3>
                  <p className="text-sm font-black text-brand-600 dark:text-brand-400">
                    {formatCfa(p.pricePerNightCfa)} <span className="text-[11px] font-medium text-slate-400">{t.perNight}</span>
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
