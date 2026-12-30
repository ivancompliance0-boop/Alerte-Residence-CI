'use client';

import React from 'react';
import { Phone, Mail, UserRound } from 'lucide-react';

export interface BookingContact {
  name?: string | null;
  fullName?: string | null;
  phone?: string | null;
  email?: string | null;
}

/**
 * Coordonnées de l'autre partie d'une réservation (hôte pour le voyageur, voyageur pour l'hôte).
 * La plateforme met en relation : le séjour s'organise et se règle directement entre eux.
 */
export function ContactCard({ title, contact }: { title: string; contact?: BookingContact | null }) {
  if (!contact) return null;
  const name = contact.name || contact.fullName;

  return (
    <div className="p-3 rounded-xl bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-900 space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">{title}</p>
      {name && (
        <p className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-1.5">
          <UserRound className="w-3.5 h-3.5 text-slate-400" /> {name}
        </p>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {contact.phone ? (
          <a href={`tel:${contact.phone}`} className="inline-flex items-center gap-1.5 font-medium text-brand-700 dark:text-brand-300 hover:underline">
            <Phone className="w-3.5 h-3.5" /> {contact.phone}
          </a>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <Phone className="w-3.5 h-3.5" /> Téléphone non renseigné
          </span>
        )}
        {contact.email && (
          <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:underline break-all">
            <Mail className="w-3.5 h-3.5" /> {contact.email}
          </a>
        )}
      </div>
    </div>
  );
}
