'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  MapPin,
  Users,
  BedDouble,
  Bath,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Check,
  Star,
} from 'lucide-react';
import { useAuth } from '../../../lib/auth/context';
import { apiRequest } from '../../../lib/auth/api';
import { formatCfa } from '../../../lib/utils';
import { useDictionary } from '../../../lib/i18n/context';
import { logementDictionary } from '../../../lib/i18n/dictionaries/logement';
import { PaymentMethod } from '@alerte-residence/shared';

export default function LogementDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const t = useDictionary(logementDictionary);
  const id = params?.id as string;

  const [property, setProperty] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [ratings, setRatings] = useState<{ average: number | null; count: number; items: any[] } | null>(null);

  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [guestsCount, setGuestsCount] = useState(2);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.WAVE);
  const [phoneNumber, setPhoneNumber] = useState(user?.phone || '');

  const [isBooking, setIsBooking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    apiRequest(`/properties/${id}`)
      .then(setProperty)
      .catch(() => setProperty(null))
      .finally(() => setIsLoading(false));
    apiRequest(`/properties/${id}/ratings`)
      .then(setRatings)
      .catch(() => setRatings(null));
  }, [id]);

  const nightsCount =
    checkInDate && checkOutDate
      ? Math.max(0, Math.round((Date.parse(checkOutDate) - Date.parse(checkInDate)) / (1000 * 3600 * 24)))
      : 0;

  const totalAmount = property ? nightsCount * property.pricePerNightCfa + (nightsCount > 0 ? property.cleaningFeeCfa : 0) : 0;

  const handleBook = async () => {
    if (!user) {
      router.push(`/connexion?redirect=/logement/${id}`);
      return;
    }

    if (!checkInDate || !checkOutDate) {
      setErrorMsg('Veuillez sélectionner vos dates de séjour.');
      return;
    }

    if (nightsCount <= 0) {
      setErrorMsg('La date de départ doit être postérieure à la date d\'arrivée.');
      return;
    }

    if (paymentMethod !== PaymentMethod.CARD && !phoneNumber) {
      setErrorMsg('Veuillez renseigner votre numéro Mobile Money.');
      return;
    }

    setIsBooking(true);
    setErrorMsg(null);

    try {
      const res = await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: id,
          checkInDate,
          checkOutDate,
          guestsCount,
          paymentMethod,
          phoneNumber: phoneNumber || undefined,
        }),
      });

      if (res.paymentUrl && typeof window !== 'undefined') {
        window.location.href = res.paymentUrl;
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de la création de la réservation.');
      setIsBooking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!property) {
    return <div className="glass-card p-10 text-center text-sm text-slate-500">{t.notFound}</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <div className="h-72 sm:h-96 rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-800">
          {property.photos?.[0]?.url ? (
            <img src={property.photos[0].url} alt={property.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <BedDouble className="w-10 h-10" />
            </div>
          )}
        </div>

        {property.photos?.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {property.photos.slice(1, 5).map((photo: any) => (
              <div key={photo.id} className="h-20 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800">
                <img src={photo.url} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="w-3.5 h-3.5" />
            {property.commune}
            {property.trustScore > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.trustScore} {property.trustScore.toFixed(1)}
              </span>
            )}
            {ratings && ratings.average !== null && (
              <span className="ml-2 inline-flex items-center gap-1 text-ivory-700 dark:text-ivory-400 font-semibold">
                <Star className="w-3.5 h-3.5 fill-current" />
                {ratings.average} ({ratings.count} avis)
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{property.title}</h1>

          <div className="flex flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <BedDouble className="w-4 h-4" /> {property.bedrooms} {t.bedrooms}
            </span>
            <span className="flex items-center gap-1.5">
              <Bath className="w-4 h-4" /> {property.bathrooms} {t.bathrooms}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4" /> {property.maxGuests} {t.guestsMax}
            </span>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pt-2">{property.description}</p>

          {property.amenities?.length > 0 && (
            <div className="pt-4 space-y-2">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{t.amenities}</h3>
              <div className="flex flex-wrap gap-2">
                {property.amenities.map((a: string) => (
                  <span
                    key={a}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    <Check className="w-3 h-3 text-brand-600" />
                    {a.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          )}

          {ratings && ratings.items.length > 0 && (
            <div className="pt-6 space-y-3">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Avis des voyageurs ({ratings.count})
              </h3>
              <div className="space-y-3">
                {ratings.items.map((r: any) => (
                  <div key={r.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{r.authorName || 'Voyageur'}</p>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`w-3.5 h-3.5 ${n <= r.score ? 'fill-ivory-500 text-ivory-500' : 'text-slate-300 dark:text-slate-700'}`} />
                        ))}
                      </div>
                    </div>
                    {r.comment && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{r.comment}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Booking Card */}
      <div className="lg:col-span-1">
        <div className="glass-panel p-6 space-y-4 sticky top-24">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{formatCfa(property.pricePerNightCfa)}</span>
            <span className="text-xs text-slate-500">{t.perNight}</span>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-coast-50 text-coast-800 border border-coast-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-coast-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label-text">{t.checkIn}</label>
              <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">{t.checkOut}</label>
              <input type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} className="input-field" />
            </div>
          </div>

          <div>
            <label className="label-text">{t.guests}</label>
            <input
              type="number"
              min={1}
              max={property.maxGuests}
              value={guestsCount}
              onChange={(e) => setGuestsCount(parseInt(e.target.value, 10) || 1)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">{t.paymentMethod}</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: PaymentMethod.WAVE, label: 'Wave' },
                { id: PaymentMethod.ORANGE_MONEY, label: 'Orange' },
                { id: PaymentMethod.MTN_MOMO, label: 'MTN' },
                { id: PaymentMethod.MOOV_MONEY, label: 'Moov' },
                { id: PaymentMethod.CARD, label: 'Carte' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`p-2 rounded-lg border text-[11px] font-bold transition-all ${
                    paymentMethod === m.id ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-50/40 dark:bg-brand-950/40' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod !== PaymentMethod.CARD && (
            <div>
              <label className="label-text">{t.mobileMoneyNumber}</label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Ex: 0701020304"
                className="input-field"
              />
            </div>
          )}

          {nightsCount > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>{formatCfa(property.pricePerNightCfa)} × {nightsCount} {t.nights}</span>
                <span>{formatCfa(property.pricePerNightCfa * nightsCount)}</span>
              </div>
              {property.cleaningFeeCfa > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>{t.cleaningFee}</span>
                  <span>{formatCfa(property.cleaningFeeCfa)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1">
                <span>{t.total}</span>
                <span>{formatCfa(totalAmount)}</span>
              </div>
            </div>
          )}

          <button type="button" onClick={handleBook} disabled={isBooking} className="btn-accent w-full py-3 text-sm">
            {isBooking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {isBooking ? t.booking : t.bookNow}
          </button>
        </div>
      </div>
    </div>
  );
}
