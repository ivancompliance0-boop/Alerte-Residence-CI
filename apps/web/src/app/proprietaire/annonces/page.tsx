'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  PlusCircle,
  MapPin,
  Loader2,
  BedDouble,
  Eye,
  EyeOff,
  Check,
  X,
  BarChart3,
  Users,
} from 'lucide-react';
import { RequireAuth } from '../../../components/RequireAuth';
import { BookingStatusBadge } from '../../../components/BookingStatusBadge';
import { BookingChat } from '../../../components/BookingChat';
import { useAuth } from '../../../lib/auth/context';
import { apiRequest } from '../../../lib/auth/api';
import { formatCfa, formatDateOnlyFr } from '../../../lib/utils';
import { UserRole, BookingStatus } from '@alerte-residence/shared';

function AnnoncesContent() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const load = () => {
    Promise.all([apiRequest('/properties/mine'), apiRequest('/bookings/received')])
      .then(([props, received]) => {
        setProperties(props || []);
        setBookings(received || []);
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const togglePublish = async (property: any) => {
    const action = property.status === 'published' ? 'unpublish' : 'publish';
    try {
      await apiRequest(`/properties/${property.id}/${action}`, { method: 'POST' });
      load();
    } catch (err: any) {
      alert(err.message || 'Action impossible.');
    }
  };

  const respondToBooking = async (bookingId: string, status: BookingStatus) => {
    setBusyBookingId(bookingId);
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      load();
    } catch (err: any) {
      alert(err.message || 'Action impossible.');
    } finally {
      setBusyBookingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Mes annonces</h1>
            <p className="text-xs text-slate-500">Gérez vos biens et vos réservations reçues</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/proprietaire/rapports" className="btn-secondary">
            <BarChart3 className="w-4 h-4" />
            Rapports de suivi
          </Link>
          {user?.role === UserRole.AGENCY_STAFF && (
            <Link href="/proprietaire/equipe" className="btn-secondary">
              <Users className="w-4 h-4" />
              Équipe
            </Link>
          )}
          <Link href="/proprietaire/annonces/nouvelle" className="btn-accent">
            <PlusCircle className="w-4 h-4" />
            Nouvelle annonce
          </Link>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Vos biens ({properties.length})</h2>
        {properties.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-slate-500">
            Vous n&apos;avez pas encore publié d&apos;annonce.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {properties.map((p) => (
              <div key={p.id} className="glass-card overflow-hidden">
                <div className="h-32 bg-slate-200 dark:bg-slate-800">
                  {p.photos?.[0]?.url ? (
                    <img src={p.photos[0].url} alt={p.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BedDouble className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="w-3 h-3" /> {p.commune}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{p.title}</h3>
                  <p className="text-xs font-black text-brand-600 dark:text-brand-400">{formatCfa(p.pricePerNightCfa)} / nuit</p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {p.status === 'published' ? 'Publiée' : p.status === 'draft' ? 'Brouillon' : 'Suspendue'}
                  </span>

                  <button
                    type="button"
                    onClick={() => togglePublish(p)}
                    className="btn-secondary w-full text-xs mt-2"
                  >
                    {p.status === 'published' ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Dépublier
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Publier
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Réservations reçues ({bookings.length})</h2>
        {bookings.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-slate-500">Aucune réservation pour le moment.</div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div key={b.id} className="glass-card p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{b.property?.title}</h3>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {formatDateOnlyFr(b.checkInDate)} → {formatDateOnlyFr(b.checkOutDate)} · {b.guestsCount} voyageur(s)
                    </p>
                  </div>
                  <div className="text-right space-y-2">
                    <p className="font-black text-brand-600 dark:text-brand-400">{formatCfa(b.totalAmountCfa)}</p>
                    {b.status === BookingStatus.CONFIRMED && (
                      <div className="flex gap-1.5 justify-end">
                        <button
                          type="button"
                          disabled={busyBookingId === b.id}
                          onClick={() => respondToBooking(b.id, BookingStatus.COMPLETED)}
                          className="btn-secondary text-[11px] py-1.5 px-2.5"
                          title="Marquer le séjour comme terminé"
                        >
                          <Check className="w-3.5 h-3.5" /> Terminer
                        </button>
                        <button
                          type="button"
                          disabled={busyBookingId === b.id}
                          onClick={() => respondToBooking(b.id, BookingStatus.CANCELLED)}
                          className="btn-secondary text-[11px] py-1.5 px-2.5 text-coast-600"
                          title="Annuler la réservation"
                        >
                          <X className="w-3.5 h-3.5" /> Annuler
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <BookingChat bookingId={b.id} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function ProprietaireAnnoncesPage() {
  return (
    <RequireAuth allowedRoles={[UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN]}>
      <AnnoncesContent />
    </RequireAuth>
  );
}
