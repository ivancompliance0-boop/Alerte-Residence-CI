'use client';

import React from 'react';
import { Minus, Plus } from 'lucide-react';

/** Dates du séjour et nombre de voyageurs, en grand pour le téléphone. */
export function StayFields({
  checkIn,
  checkOut,
  guests,
  onChange,
  labels,
}: {
  checkIn: string;
  checkOut: string;
  guests: number;
  onChange: (next: { checkIn?: string; checkOut?: string; guests?: number }) => void;
  labels: { arrival: string; departure: string; travellers: string };
}) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <label htmlFor="stay-in" className="label-text">
            {labels.arrival}
          </label>
          <input id="stay-in" type="date" min={today} value={checkIn} onChange={(e) => onChange({ checkIn: e.target.value })} className="input-field min-w-0 px-3 appearance-none" />
        </div>
        <div className="min-w-0">
          <label htmlFor="stay-out" className="label-text">
            {labels.departure}
          </label>
          <input id="stay-out" type="date" min={checkIn || today} value={checkOut} onChange={(e) => onChange({ checkOut: e.target.value })} className="input-field min-w-0 px-3 appearance-none" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 px-4 py-3">
        <span className="text-[15px] text-slate-800">{labels.travellers}</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange({ guests: Math.max(1, guests - 1) })}
            disabled={guests <= 1}
            aria-label="Moins"
            className="w-9 h-9 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-40"
          >
            <Minus className="w-4 h-4" aria-hidden />
          </button>
          <span className="w-6 text-center text-[15px] font-medium text-slate-900 tabular-nums" aria-live="polite">
            {guests}
          </span>
          <button
            type="button"
            onClick={() => onChange({ guests: Math.min(20, guests + 1) })}
            disabled={guests >= 20}
            aria-label="Plus"
            className="w-9 h-9 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-40"
          >
            <Plus className="w-4 h-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

/** « 12 janv. → 15 janv. » — résumé court des dates choisies. */
export function shortDates(checkIn: string, checkOut: string, language: 'fr' | 'en' = 'fr'): string | null {
  if (!checkIn && !checkOut) return null;
  const fmt = (value: string) => new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' }).format(new Date(`${value}T12:00:00`));
  if (checkIn && checkOut) return `${fmt(checkIn)} → ${fmt(checkOut)}`;
  return fmt(checkIn || checkOut);
}
