'use client';

import React from 'react';
import { BedDouble, Building2, Home, LayoutGrid, Trees, type LucideIcon } from 'lucide-react';
import { PropertyType } from '@alerte-residence/shared';
import { useLanguage } from '../lib/i18n/context';
import { cn } from '../lib/utils';

export type TypeFilter = 'all' | PropertyType;

const TABS: { key: TypeFilter; icon: LucideIcon; fr: string; en: string }[] = [
  { key: 'all', icon: LayoutGrid, fr: 'Tous', en: 'All' },
  { key: PropertyType.STUDIO, icon: Home, fr: 'Studios', en: 'Studios' },
  { key: PropertyType.APPARTEMENT, icon: Building2, fr: 'Appartements', en: 'Apartments' },
  { key: PropertyType.VILLA, icon: Trees, fr: 'Villas', en: 'Villas' },
  { key: PropertyType.CHAMBRE_MEUBLEE, icon: BedDouble, fr: 'Chambres', en: 'Rooms' },
];

/** Onglets « type de bien » : une rangée qui défile au doigt sur téléphone. */
export function TypeTabs({ value, onChange, label }: { value: TypeFilter; onChange: (value: TypeFilter) => void; label: string }) {
  const { language } = useLanguage();
  return (
    <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label={label}>
      {TABS.map((tab) => {
        const active = value === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              'shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-medium border transition-colors',
              active ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
            )}
          >
            <tab.icon className="w-4 h-4" strokeWidth={1.75} aria-hidden />
            {language === 'en' ? tab.en : tab.fr}
          </button>
        );
      })}
    </div>
  );
}
