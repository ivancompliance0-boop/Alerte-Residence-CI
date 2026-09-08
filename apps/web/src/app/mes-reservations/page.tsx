'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, MapPin, Loader2, BedDouble } from 'lucide-react';
import { RequireAuth } from '../../components/RequireAuth';
import { BookingStatusBadge } from '../../components/BookingStatusBadge';
import { BookingChat } from '../../components/BookingChat';
import { apiRequest } from '../../lib/auth/api';
import { formatCfa, formatDateOnlyFr } from '../../lib/utils';

export default function MesReservationsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiRequest('/bookings/mine')
      .then(setBookings)
      .catch(() => setBookings([]))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <RequireAuth>
      <div className="space-y-6">
        <div className="glass-card p-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Mes réservations</h1>
            <p className="text-xs text-slate-500">Historique et suivi de vos séjours réservés</p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="glass-card p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">Vous n&apos;avez pas encore de réservation.</p>
            <Link href="/recherche" className="btn-primary inline-flex">
              Rechercher une résidence
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div key={b.id} className="glass-card p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-full sm:w-24 h-20 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                    {b.property?.coverPhotoUrl ? (
                      <img src={b.property.coverPhotoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <BedDouble className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{b.property?.title || 'Annonce'}</h3>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {b.property?.commune}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {formatDateOnlyFr(b.checkInDate)} → {formatDateOnlyFr(b.checkOutDate)} · {b.nightsCount} nuit(s) · {b.guestsCount} voyageur(s)
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-black text-brand-600 dark:text-brand-400">{formatCfa(b.totalAmountCfa)}</p>
                  </div>
                </div>

                <BookingChat bookingId={b.id} />
              </div>
            ))}
          </div>
        )}
      </div>
    </RequireAuth>
  );
}
