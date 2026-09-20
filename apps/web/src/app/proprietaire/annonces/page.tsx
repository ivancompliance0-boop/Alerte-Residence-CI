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
  Trash2,
  Pencil,
  Sparkles,
  Star,
} from 'lucide-react';
import { RequireAuth } from '../../../components/RequireAuth';
import { BookingStatusBadge } from '../../../components/BookingStatusBadge';
import { BookingChat } from '../../../components/BookingChat';
import { PublishDeclarationModal } from '../../../components/PublishDeclarationModal';
import { useAuth } from '../../../lib/auth/context';
import { apiRequest } from '../../../lib/auth/api';
import { formatCfa, formatDateOnlyFr } from '../../../lib/utils';
import {
  UserRole,
  BookingStatus,
  BoostTier,
  BOOST_PRICING,
  PaymentMethod,
} from '@alerte-residence/shared';

const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: PaymentMethod.WAVE, label: 'Wave' },
  { id: PaymentMethod.ORANGE_MONEY, label: 'Orange Money' },
  { id: PaymentMethod.MTN_MOMO, label: 'MTN MoMo' },
  { id: PaymentMethod.MOOV_MONEY, label: 'Moov Money' },
];

function AnnoncesContent() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [busyPropertyId, setBusyPropertyId] = useState<string | null>(null);
  const [declarationTarget, setDeclarationTarget] = useState<any | null>(null);
  const [boostTarget, setBoostTarget] = useState<any | null>(null);
  const [boostTier, setBoostTier] = useState<BoostTier>(BoostTier.BOOSTER);
  const [boostPaymentMethod, setBoostPaymentMethod] = useState<PaymentMethod>(PaymentMethod.WAVE);
  const [boostPhone, setBoostPhone] = useState(user?.phone || '');
  const [boostError, setBoostError] = useState<string | null>(null);
  const [isBoosting, setIsBoosting] = useState(false);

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

  const togglePublish = (property: any) => {
    if (property.status === 'published') {
      unpublish(property);
    } else {
      setDeclarationTarget(property);
    }
  };

  const unpublish = async (property: any) => {
    setBusyPropertyId(property.id);
    try {
      await apiRequest(`/properties/${property.id}/unpublish`, { method: 'POST' });
      load();
    } catch (err: any) {
      alert(err.message || 'Action impossible.');
    } finally {
      setBusyPropertyId(null);
    }
  };

  const confirmPublish = async () => {
    if (!declarationTarget) return;
    setBusyPropertyId(declarationTarget.id);
    try {
      await apiRequest(`/properties/${declarationTarget.id}/publish`, {
        method: 'POST',
        body: JSON.stringify({ declarationAccepted: true }),
      });
      setDeclarationTarget(null);
      load();
    } catch (err: any) {
      alert(err.message || 'Action impossible.');
    } finally {
      setBusyPropertyId(null);
    }
  };

  const deleteProperty = async (property: any) => {
    if (!window.confirm(`Supprimer définitivement l'annonce "${property.title}" ? Cette action est irréversible.`)) {
      return;
    }
    setBusyPropertyId(property.id);
    try {
      await apiRequest(`/properties/${property.id}`, { method: 'DELETE' });
      load();
    } catch (err: any) {
      alert(err.message || 'Suppression impossible.');
    } finally {
      setBusyPropertyId(null);
    }
  };

  const openBoost = (property: any) => {
    setBoostTarget(property);
    setBoostTier(BoostTier.BOOSTER);
    setBoostError(null);
  };

  const confirmBoost = async () => {
    if (!boostTarget) return;
    if (!boostPhone) {
      setBoostError('Veuillez renseigner le numéro Mobile Money pour le prélèvement.');
      return;
    }
    setIsBoosting(true);
    setBoostError(null);
    try {
      const res = await apiRequest(`/properties/${boostTarget.id}/boost`, {
        method: 'POST',
        body: JSON.stringify({
          propertyId: boostTarget.id,
          tier: boostTier,
          paymentMethod: boostPaymentMethod,
          phoneNumber: boostPhone,
        }),
      });
      if (res.paymentUrl && typeof window !== 'undefined') {
        window.location.href = res.paymentUrl;
      }
    } catch (err: any) {
      setBoostError(err.message || "Échec de l'initialisation du paiement.");
      setIsBoosting(false);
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
                <div className="h-32 bg-slate-200 dark:bg-slate-800 relative">
                  {p.photos?.[0]?.url ? (
                    <img src={p.photos[0].url} alt={p.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BedDouble className="w-6 h-6" />
                    </div>
                  )}
                  {p.isBoosted && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-ivory-500 text-slate-900">
                      <Star className="w-3 h-3" /> En vedette
                    </span>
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
                    disabled={busyPropertyId === p.id}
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

                  {p.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => openBoost(p)}
                      className="btn-secondary w-full text-xs bg-ivory-50 dark:bg-ivory-950/30 text-ivory-800 dark:text-ivory-300 border-ivory-300"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Mettre en avant
                    </button>
                  )}

                  <div className="flex gap-1.5">
                    <Link
                      href={`/proprietaire/annonces/${p.id}/modifier`}
                      className="btn-secondary flex-1 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Modifier
                    </Link>
                    <button
                      type="button"
                      disabled={busyPropertyId === p.id}
                      onClick={() => deleteProperty(p)}
                      className="btn-secondary flex-1 text-xs text-coast-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Supprimer
                    </button>
                  </div>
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

      <PublishDeclarationModal
        open={!!declarationTarget}
        isSubmitting={busyPropertyId === declarationTarget?.id}
        onCancel={() => setDeclarationTarget(null)}
        onConfirm={confirmPublish}
      />

      {boostTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="glass-panel max-w-md w-full p-6 space-y-5 relative">
            <button
              type="button"
              onClick={() => setBoostTarget(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-ivory-50 dark:bg-ivory-950/60 text-ivory-600 dark:text-ivory-400 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Mettre en avant</h2>
                <p className="text-[11px] text-slate-500">{boostTarget.title}</p>
              </div>
            </div>

            {boostError && (
              <div className="p-2.5 rounded-lg bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 text-xs">
                {boostError}
              </div>
            )}

            <div className="space-y-2">
              {(Object.values(BoostTier) as BoostTier[]).map((tier) => {
                const pricing = BOOST_PRICING[tier];
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setBoostTier(tier)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border-2 text-left transition-colors ${
                      boostTier === tier
                        ? 'border-ivory-500 bg-ivory-50 dark:bg-ivory-950/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{pricing.label}</p>
                      <p className="text-[11px] text-slate-500">En tête d&apos;affiche pendant {pricing.durationDays} jours</p>
                    </div>
                    <p className="text-sm font-black text-ivory-700 dark:text-ivory-400">{formatCfa(pricing.priceCfa)}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="label-text">Moyen de paiement</label>
              <div className="grid grid-cols-2 gap-1.5">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBoostPaymentMethod(m.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      boostPaymentMethod === m.id
                        ? 'bg-brand-50 border-brand-500 text-brand-800 dark:bg-brand-950 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label-text">Numéro Mobile Money</label>
              <input
                type="tel"
                value={boostPhone}
                onChange={(e) => setBoostPhone(e.target.value)}
                className="input-field"
                placeholder="Ex: 0700000000"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setBoostTarget(null)} className="btn-secondary flex-1">
                Annuler
              </button>
              <button type="button" onClick={confirmBoost} disabled={isBoosting} className="btn-accent flex-1">
                {isBoosting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {isBoosting ? 'Redirection...' : 'Payer et booster'}
              </button>
            </div>
          </div>
        </div>
      )}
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
