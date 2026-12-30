'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, MapPin, Loader2, BedDouble, Star, X } from 'lucide-react';
import { RequireAuth } from '../../components/RequireAuth';
import { BookingStatusBadge } from '../../components/BookingStatusBadge';
import { BookingChat } from '../../components/BookingChat';
import { ContactCard } from '../../components/ContactCard';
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
      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Noter ce séjour</p>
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

  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const load = () => {
    apiRequest('/bookings/mine')
      .then(setBookings)
      .catch(() => setBookings([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const cancelBooking = async (bookingId: string) => {
    if (!window.confirm('Annuler cette réservation ?')) return;
    setBusyBookingId(bookingId);
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: BookingStatus.CANCELLED }),
      });
      load();
    } catch (err: any) {
      alert(err.message || 'Annulation impossible.');
    } finally {
      setBusyBookingId(null);
    }
  };

  return (
    <RequireAuth>
      <div className="space-y-6">
        <div className="pb-5 sm:pb-6 border-b border-slate-200/80">
          <div>
            <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Mes réservations</h1>
            <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Vos demandes et séjours. L&apos;hôte accepte ou refuse chaque demande ; le séjour se règle directement avec lui.
            </p>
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
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{b.property?.title || 'Annonce'}</h3>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {b.property?.commune}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {formatDateOnlyFr(b.checkInDate)} → {formatDateOnlyFr(b.checkOutDate)} · {b.nightsCount} nuit(s) · {b.guestsCount} voyageur(s)
                    </p>
                  </div>

                  <div className="text-right space-y-2">
                    <div>
                      <p className="font-semibold text-brand-600 dark:text-brand-400">{formatCfa(b.totalAmountCfa)}</p>
                      <p className="text-[10px] text-slate-500">à régler avec l&apos;hôte</p>
                    </div>
                    {(b.status === BookingStatus.PENDING || b.status === BookingStatus.CONFIRMED) && (
                      <button
                        type="button"
                        disabled={busyBookingId === b.id}
                        onClick={() => cancelBooking(b.id)}
                        className="btn-secondary text-[11px] py-1.5 px-2.5 text-coast-600"
                      >
                        <X className="w-3.5 h-3.5" /> Annuler
                      </button>
                    )}
                  </div>
                </div>

                {b.status === BookingStatus.PENDING && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    En attente de la réponse de l&apos;hôte. Vous pouvez le contacter directement.
                  </p>
                )}
                {b.cancellationReason && (b.status === BookingStatus.CANCELLED || b.status === BookingStatus.REJECTED) && (
                  <p className="text-[11px] text-slate-500">Motif : {b.cancellationReason}</p>
                )}
                <ContactCard title="Contacter l'hôte" contact={b.host} />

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
