'use client';

import React, { useEffect, useRef, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, Loader2, Search, SlidersHorizontal, Users } from 'lucide-react';
import { CI_CITIES, cityOfCommune } from '@alerte-residence/shared';
import { apiRequest } from '../../lib/auth/api';
import { PropertyCard } from '../../components/PropertyCard';
import { TypeTabs, type TypeFilter } from '../../components/TypeTabs';
import { CityFilter } from '../../components/CityFilter';
import { Sheet } from '../../components/Sheet';
import { StayFields, shortDates } from '../../components/StayFields';
import { useDictionary, useLanguage } from '../../lib/i18n/context';
import { rechercheDictionary } from '../../lib/i18n/dictionaries/recherche';

interface Filters {
  city: string;
  commune: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  type: TypeFilter;
}

const knownCity = (name: string) => CI_CITIES.find((c) => c.name.toLowerCase() === name.trim().toLowerCase())?.name || '';

function RechercheContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useDictionary(rechercheDictionary);
  const { language } = useLanguage();

  const [filters, setFilters] = useState<Filters>(() => {
    const commune = searchParams?.get('commune') || '';
    // Une commune seule (ancien lien) suffit à retrouver sa ville
    const city = knownCity(searchParams?.get('city') || '') || (commune ? knownCity(cityOfCommune(commune)) : '');
    const isOwnCity = city && city.toLowerCase() === commune.toLowerCase();
    return {
      city,
      commune: isOwnCity ? '' : commune,
      checkIn: searchParams?.get('checkIn') || '',
      checkOut: searchParams?.get('checkOut') || '',
      guests: Math.max(1, parseInt(searchParams?.get('guests') || '2', 10) || 2),
      type: 'all',
    };
  });
  // Brouillon des dates et voyageurs, appliqué au clic sur « Rechercher »
  const [draft, setDraft] = useState({ checkIn: filters.checkIn, checkOut: filters.checkOut, guests: filters.guests });
  const [sheetOpen, setSheetOpen] = useState(false);

  const [results, setResults] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Seule la réponse de la dernière recherche lancée est affichée
  const lastRequest = useRef(0);

  useEffect(() => {
    const requestId = ++lastRequest.current;
    const isLatest = () => requestId === lastRequest.current;
    setIsLoading(true);

    const params = new URLSearchParams();
    if (filters.commune) params.set('commune', filters.commune);
    else if (filters.city) params.set('city', filters.city);
    if (filters.checkIn) params.set('checkIn', filters.checkIn);
    if (filters.checkOut) params.set('checkOut', filters.checkOut);
    if (filters.guests) params.set('guests', String(filters.guests));

    // L'adresse de la page suit les filtres : on peut la partager ou revenir en arrière
    const shareable = new URLSearchParams(params);
    if (filters.commune && filters.city) shareable.set('city', filters.city);
    router.replace(`/recherche?${shareable.toString()}`, { scroll: false });

    if (filters.type !== 'all') params.set('type', filters.type);
    params.set('limit', '24');

    apiRequest(`/properties?${params.toString()}`)
      .then((data) => {
        if (!isLatest()) return;
        setResults(data.items || []);
        setTotal(data.total || 0);
      })
      .catch(() => {
        if (!isLatest()) return;
        setResults([]);
        setTotal(0);
      })
      .finally(() => isLatest() && setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const applyDraft = (e?: React.FormEvent) => {
    e?.preventDefault();
    setFilters((f) => ({ ...f, ...draft }));
    setSheetOpen(false);
  };

  const place = filters.commune || filters.city;
  const dates = shortDates(filters.checkIn, filters.checkOut, language);

  const field = 'bg-white px-4 py-2.5 flex items-center gap-3 focus-within:bg-sand-50';
  const fieldLabel = 'block text-[11px] text-slate-500';
  const fieldInput = 'w-full bg-transparent text-sm text-slate-900 outline-none';

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="text-[1.6rem] leading-tight sm:text-4xl text-slate-900 truncate">
            <span className="lg:hidden">{place || t.titleShort}</span>
            <span className="hidden lg:inline">{place ? t.titleIn(place) : t.title}</span>
          </h1>
          <p className="text-sm text-slate-500" aria-live="polite">
            {isLoading ? t.searching : t.resultsFound(total)}
          </p>
        </div>

        {/* Téléphone : dates et voyageurs dans un panneau */}
        <button
          type="button"
          onClick={() => {
            setDraft({ checkIn: filters.checkIn, checkOut: filters.checkOut, guests: filters.guests });
            setSheetOpen(true);
          }}
          className="lg:hidden shrink-0 inline-flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-full bg-white border border-slate-200 text-[13px] text-slate-800 shadow-card"
        >
          <SlidersHorizontal className="w-4 h-4 text-brand-700" strokeWidth={1.75} aria-hidden />
          <span className="max-w-[9.5rem] truncate">
            {dates || t.anyDates} · {filters.guests}
          </span>
          <Users className="w-3.5 h-3.5 text-slate-400 -ml-1" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <CityFilter
        city={filters.city}
        commune={filters.commune}
        onChange={({ city, commune }) => setFilters((f) => ({ ...f, city, commune }))}
        allLabel={t.allCities}
        allCommunesLabel={t.allCommunes}
        label={t.where}
      />

      {/* Ordinateur : dates et voyageurs dans une barre */}
      <form onSubmit={applyDraft} className="hidden lg:flex rounded-3xl bg-white border border-slate-200/80 shadow-card p-2.5 gap-2.5 max-w-3xl">
        <div className="flex-1 grid grid-cols-[1fr_1fr_0.8fr] gap-px rounded-2xl overflow-hidden bg-slate-200/80 border border-slate-200/80">
          <label className={field}>
            <CalendarDays className="w-4 h-4 text-brand-600 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="flex-1 min-w-0">
              <span className={fieldLabel}>{t.arrival}</span>
              <input type="date" value={draft.checkIn} onChange={(e) => setDraft((d) => ({ ...d, checkIn: e.target.value }))} className={fieldInput} />
            </span>
          </label>
          <label className={field}>
            <span className="flex-1 min-w-0">
              <span className={fieldLabel}>{t.departure}</span>
              <input type="date" value={draft.checkOut} min={draft.checkIn || undefined} onChange={(e) => setDraft((d) => ({ ...d, checkOut: e.target.value }))} className={fieldInput} />
            </span>
          </label>
          <label className={field}>
            <Users className="w-4 h-4 text-brand-600 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="flex-1 min-w-0">
              <span className={fieldLabel}>{t.travellers}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={draft.guests}
                onChange={(e) => setDraft((d) => ({ ...d, guests: Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1)) }))}
                className={fieldInput}
              />
            </span>
          </label>
        </div>
        <button type="submit" className="btn-primary px-7 rounded-2xl text-[15px]">
          <Search className="w-4 h-4" aria-hidden />
          {t.filter}
        </button>
      </form>

      <TypeTabs value={filters.type} onChange={(type) => setFilters((f) => ({ ...f, type }))} label={t.types} />

      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl sm:rounded-3xl aspect-[3/4] sm:aspect-[4/5] animate-pulse bg-sand-100" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-1">
          <p className="text-[15px] text-slate-700">{t.noResults}</p>
          <p className="text-sm text-slate-500">{t.noResultsHint}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {results.map((p, i) => (
            <PropertyCard key={p.id} property={p} index={i} />
          ))}
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t.filtersTitle}
        footer={
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setDraft({ checkIn: '', checkOut: '', guests: 2 })} className="px-3 py-3 text-sm text-slate-600 underline underline-offset-4">
              {t.reset}
            </button>
            <button type="button" onClick={() => applyDraft()} className="btn-primary flex-1 py-3.5 rounded-xl text-[15px]">
              {t.apply}
            </button>
          </div>
        }
      >
        <StayFields {...draft} onChange={(next) => setDraft((d) => ({ ...d, ...next }))} labels={{ arrival: t.arrival, departure: t.departure, travellers: t.travellers }} />
      </Sheet>
    </div>
  );
}

export default function RecherchePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <RechercheContent />
    </Suspense>
  );
}
