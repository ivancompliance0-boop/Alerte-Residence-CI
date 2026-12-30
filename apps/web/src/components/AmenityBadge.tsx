'use client';

import React from 'react';
import { getAmenity } from '../lib/amenities';
import { useLanguage } from '../lib/i18n/context';

/** Un équipement : son icône et son libellé. `compact` pour les cartes d'annonce. */
export function AmenityBadge({ amenityKey, compact = false }: { amenityKey: string; compact?: boolean }) {
  const { language } = useLanguage();
  const amenity = getAmenity(amenityKey);
  const Icon = amenity.icon;
  const label = language === 'en' ? amenity.en : amenity.fr;

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
        <Icon className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" strokeWidth={1.75} aria-hidden />
        {label}
      </span>
    );
  }

  return (
    <span className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
      <span className="w-9 h-9 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
        <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden />
      </span>
      {label}
    </span>
  );
}
