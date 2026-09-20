'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, MapPin, Loader2, BedDouble, Star } from 'lucide-react';
import { RequireAuth } from '../../components/RequireAuth';
import { BookingStatusBadge } from '../../components/BookingStatusBadge';
import { BookingChat } from '../../components/BookingChat';
import { apiRequest } from '../../lib/auth/api';
import { formatCfa, formatDateOnlyFr } from '../../lib/utils';
import { BookingStatus } from '@alerte-residence/shared';

function RatingForm({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (score < 1) {
      setError('Choisissez une note de 1 à 5 étoiles.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/bookings/${bookingId}/rating`, {
        method: 'POST',
        body: JSON.stringify({ score, comment: comment.trim() || undefined }),
      });
      onDone();
    } catch (err: any) {
      if ((err.message || '').toLowerCase().includes('déjà noté')) {
        onDone();
      } else {
        setError(err.message || "Échec de l'envoi de la note.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Noter ce séjour</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setScore(n)} aria-label={`${n} étoiles`}>
            <Star
              className={`w-5 h-5 ${n <= score ? 'fill-ivory-500 text-ivory-500' : 'text-slate-300 dark:text-slate-700'}`}
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={2}
        maxLength={500}
        placeholder="Un commentaire sur votre séjour (facultatif)"
        className="input-field text-xs"
      />
      {error && <p className="text-[11px] text-rose-600">{error}</p>}
      <button type="button" onClick={submit} disabled={isSubmitting} className="btn-accent text-xs py-1.5 px-3">
        {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
        {isSubmitting ? 'Envoi...' : 'Envoyer ma note'}
      </button>
    </div>
  );
}

export default function MesReservationsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [ratedBookingIds, setRatedBookingIds] = useState<Set<string>>(new Set());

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

                {b.status === BookingStatus.COMPLETED && (
                  ratedBookingIds.has(b.id) ? (
                    <p className="text-[11px] text-emerald-600 font-medium">Merci, votre note a bien été enregistrée.</p>
                  ) : (
                    <RatingForm
                      bookingId={b.id}
                      onDone={() => setRatedBookingIds((prev) => new Set(prev).add(b.id))}
                    />
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </RequireAuth>
  );
}
