'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Users,
  BedDouble,
  Bath,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Send,
  Check,
  Star,
  CheckCircle2,
  Handshake,
} from 'lucide-react';
import { useAuth } from '../../../lib/auth/context';
import { apiRequest } from '../../../lib/auth/api';
import { formatCfa } from '../../../lib/utils';
import { useDictionary } from '../../../lib/i18n/context';
import { logementDictionary } from '../../../lib/i18n/dictionaries/logement';
import { ContactCard } from '../../../components/ContactCard';
import { PhotoGallery } from '../../../components/PhotoGallery';
import { AmenityBadge } from '../../../components/AmenityBadge';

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
  const [phoneNumber, setPhoneNumber] = useState(user?.phone || '');
  const [sentRequest, setSentRequest] = useState<any | null>(null);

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

  useEffect(() => {
    if (user?.phone) setPhoneNumber((current) => current || user.phone || '');
  }, [user?.phone]);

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

    if (!phoneNumber.trim()) {
      setErrorMsg('Indiquez votre numéro de téléphone pour que l\'hôte puisse vous contacter.');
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
          phoneNumber: phoneNumber.trim(),
        }),
      });

      setSentRequest(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'envoi de la demande de réservation.');
    } finally {
      setIsBooking(false);
    }
  };

  // Téléphone : une barre « Réserver » reste sous le pouce tant que le formulaire n'est pas à l'écran
  const bookingRef = useRef<HTMLDivElement>(null);
  const [bookingVisible, setBookingVisible] = useState(false);
  const hasProperty = Boolean(property);
  useEffect(() => {
    const el = bookingRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setBookingVisible(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasProperty]);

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
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
      <div className="lg:col-span-2 space-y-6">
        <PhotoGallery photos={property.photos || []} title={property.title} />

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="w-3.5 h-3.5" />
            {property.commune}
            {property.trustScore > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.trustScore} {property.trustScore.toFixed(1)}
              </span>
            )}
            {ratings && ratings.average !== null && (
              <span className="ml-2 inline-flex items-center gap-1 text-ivory-700 dark:text-ivory-400 font-medium">
                <Star className="w-3.5 h-3.5 fill-current" />
                {ratings.average} ({ratings.count} avis)
              </span>
            )}
          </div>
          <h1 className="text-[1.7rem] leading-tight sm:text-4xl text-slate-900 dark:text-white text-balance">{property.title}</h1>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-slate-600 dark:text-slate-400 pt-1">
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

          <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed pt-2 max-w-2xl">{property.description}</p>

          {property.amenities?.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-200/80 space-y-4">
              <h2 className="text-xl sm:text-2xl text-slate-900 dark:text-white">{t.amenities}</h2>
              <div className="grid grid-cols-2 gap-x-4 sm:gap-x-6 gap-y-3">
                {property.amenities.map((a: string) => (
                  <AmenityBadge key={a} amenityKey={a} />
                ))}
              </div>
            </div>
          )}

          {ratings && ratings.items.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-200/80 space-y-4">
              <h2 className="text-xl sm:text-2xl text-slate-900 dark:text-white">
                Avis des voyageurs ({ratings.count})
              </h2>
              <div className="space-y-3">
                {ratings.items.map((r: any) => (
                  <div key={r.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{r.authorName || 'Voyageur'}</p>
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
      <div className="lg:col-span-1 scroll-mt-20" ref={bookingRef}>
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-card-hover p-5 sm:p-6 space-y-4 lg:sticky lg:top-28">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-semibold text-slate-900 dark:text-white">{formatCfa(property.pricePerNightCfa)}</span>
            <span className="text-xs text-slate-500">{t.perNight}</span>
          </div>

          {sentRequest ? (
            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.requestSentTitle}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{t.requestSentText}</p>
                </div>
              </div>
              <ContactCard title={t.hostContact} contact={sentRequest.host} />
              <div className="text-xs text-slate-600 dark:text-slate-400 flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>{t.estimatedTotal}</span>
                <span className="font-semibold text-slate-900 dark:text-white">{formatCfa(sentRequest.totalAmountCfa)}</span>
              </div>
              <Link href="/mes-reservations" className="btn-primary w-full py-2.5 text-sm">
                {t.seeMyRequests}
              </Link>
            </div>
          ) : (
            <>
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
                <label className="label-text">{t.contactPhone}</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Ex: 0701020304"
                  className="input-field"
                />
                <p className="text-[11px] text-slate-500 mt-1">{t.contactPhoneHint}</p>
              </div>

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
                  <div className="flex justify-between font-semibold text-slate-900 dark:text-white pt-1">
                    <span>{t.estimatedTotal}</span>
                    <span>{formatCfa(totalAmount)}</span>
                  </div>
                </div>
              )}

              <button type="button" onClick={handleBook} disabled={isBooking} className="btn-primary w-full py-3.5 rounded-2xl text-[15px]">
                {isBooking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isBooking ? t.booking : t.bookNow}
              </button>

              <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
                <Handshake className="w-3.5 h-3.5 shrink-0 mt-0.5 text-brand-600" />
                <span>{t.noOnlinePayment}</span>
              </p>
            </>
          )}
        </div>
      </div>

      {!sentRequest && !bookingVisible && (
        <div className="lg:hidden fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-4 py-2.5 flex items-center justify-between gap-4 animate-fade-in">
          <p className="min-w-0">
            <span className="block text-base font-semibold text-slate-900 tabular-nums leading-tight">{formatCfa(property.pricePerNightCfa)}</span>
            <span className="block text-[11px] text-slate-500">{t.perNightLong}</span>
          </p>
          <button
            type="button"
            onClick={() => bookingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="btn-primary shrink-0 px-6 py-3 rounded-full"
          >
            {t.reserve}
          </button>
        </div>
      )}
    </div>
  );
}
