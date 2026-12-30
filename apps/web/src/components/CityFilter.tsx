'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import { CI_CITIES } from '@alerte-residence/shared';
import { cn } from '../lib/utils';

const row = '-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar';

/**
 * Filtre par ville : une rangée de villes de Côte d'Ivoire à faire défiler,
 * puis, pour une ville qui en compte plusieurs (Abidjan), la rangée de ses communes.
 */
export function CityFilter({
  city,
  commune,
  onChange,
  allLabel,
  allCommunesLabel,
  label,
}: {
  city: string;
  commune: string;
  onChange: (next: { city: string; commune: string }) => void;
  allLabel: string;
  allCommunesLabel: string;
  label: string;
}) {
  const communes = CI_CITIES.find((c) => c.name === city)?.communes || [];

  return (
    <div className="space-y-2.5">
      <div className={row} role="tablist" aria-label={label}>
        {[{ name: '' }, ...CI_CITIES].map((c) => {
          const active = city === c.name;
          return (
            <button
              key={c.name || 'all'}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange({ city: c.name, commune: '' })}
              className={cn(
                'shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium border transition-colors',
                active ? 'bg-brand-700 border-brand-700 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300',
              )}
            >
              {c.name ? null : <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />}
              {c.name || allLabel}
            </button>
          );
        })}
      </div>

      {communes.length > 1 && (
        <div className={row} role="tablist" aria-label={allCommunesLabel}>
          {['', ...communes].map((name) => {
            const active = commune === name;
            return (
              <button
                key={name || 'all'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChange({ city, commune: name })}
                className={cn(
                  'shrink-0 px-3 py-1.5 rounded-full text-[13px] transition-colors',
                  active ? 'bg-brand-50 text-brand-800 font-medium' : 'text-slate-600 hover:bg-sand-100',
                )}
              >
                {name || allCommunesLabel}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
