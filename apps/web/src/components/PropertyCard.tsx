'use client';

import React from 'react';
import Link from 'next/link';
import { Bath, BedDouble, MapPin, Star, Users } from 'lucide-react';
import { PhotoCarousel } from './PhotoCarousel';
import { AmenityBadge } from './AmenityBadge';
import { getAmenity } from '../lib/amenities';
import { formatCfa } from '../lib/utils';
import { useLanguage } from '../lib/i18n/context';

const LABELS = {
  fr: { perNight: 'par nuit', perNightShort: '/ nuit', featured: 'En vedette', bedrooms: 'ch.', bathrooms: 'sdb', guests: 'pers.' },
  en: { perNight: 'per night', perNightShort: '/ night', featured: 'Featured', bedrooms: 'bed.', bathrooms: 'bath.', guests: 'guests' },
};

/**
 * Carte d'annonce : les photos du bien défilent toutes seules, sans cliquer ;
 * un clic ouvre la fiche complète avec la galerie en grand.
 * Sur téléphone la carte est compacte, pour tenir à deux par ligne comme dans une application.
 */
export function PropertyCard({ property, index = 0 }: { property: any; index?: number }) {
  const { language } = useLanguage();
  const t = LABELS[language] || LABELS.fr;
  const amenities: string[] = property.amenities || [];
  // Sur une carte, la vignette suffit : chargement plus rapide, surtout sur mobile
  const photos = (property.photos || []).map((photo: any) => ({ id: photo.id, url: photo.thumbnailUrl || photo.url }));

  return (
    <Link
      href={`/logement/${property.id}`}
      className="group flex flex-col rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 overflow-hidden shadow-card hover:shadow-card-hover sm:hover:-translate-y-1 transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
    >
      <div className="relative">
        <PhotoCarousel
          photos={photos}
          alt={property.title}
          className="aspect-square sm:aspect-[4/3]"
          startDelayMs={(index % 3) * 900}
          priority={index < 4}
        />
        {property.isBoosted && (
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-medium bg-white/95 text-slate-900 shadow-sm">
            <Star className="w-3 h-3 fill-ivory-500 text-ivory-500" aria-hidden /> {t.featured}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5 sm:gap-3 p-3 sm:p-5 flex-1">
        <div className="space-y-0.5 sm:space-y-1">
          <p className="flex items-center gap-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="truncate">{property.commune}</span>
          </p>
          <h3 className="text-[13px] sm:text-base leading-snug font-medium text-slate-900 dark:text-white line-clamp-2">{property.title}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-4 gap-y-1 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1 sm:gap-1.5">
            <BedDouble className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden />
            {property.bedrooms}
            <span className="hidden sm:inline">{t.bedrooms}</span>
            <span className="sr-only sm:hidden">{t.bedrooms}</span>
          </span>
          {property.bathrooms != null && (
            <span className="inline-flex items-center gap-1 sm:gap-1.5">
              <Bath className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden />
              {property.bathrooms}
              <span className="hidden sm:inline">{t.bathrooms}</span>
              <span className="sr-only sm:hidden">{t.bathrooms}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 sm:gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden />
            {property.maxGuests}
            <span className="hidden sm:inline">{t.guests}</span>
            <span className="sr-only sm:hidden">{t.guests}</span>
          </span>
        </div>

        {amenities.length > 0 && (
          <>
            {/* Téléphone : icônes seules */}
            <div className="flex sm:hidden items-center gap-2 text-slate-500">
              {amenities.slice(0, 4).map((a) => {
                const amenity = getAmenity(a);
                const label = language === 'en' ? amenity.en : amenity.fr;
                return (
                  <span key={a} title={label} className="w-6 h-6 rounded-full bg-sand-100 flex items-center justify-center">
                    <amenity.icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
                    <span className="sr-only">{label}</span>
                  </span>
                );
              })}
              {amenities.length > 4 && <span className="text-[11px] text-slate-400">+{amenities.length - 4}</span>}
            </div>
            {/* Écrans plus larges : icône et libellé */}
            <div className="hidden sm:flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
              {amenities.slice(0, 3).map((a) => (
                <AmenityBadge key={a} amenityKey={a} compact />
              ))}
              {amenities.length > 3 && <span className="text-xs text-slate-400">+{amenities.length - 3}</span>}
            </div>
          </>
        )}

        <p className="mt-auto pt-0.5 sm:pt-1 text-slate-900 dark:text-white">
          <span className="text-sm sm:text-[17px] font-semibold tabular-nums">{formatCfa(property.pricePerNightCfa)}</span>{' '}
          <span className="hidden sm:inline text-xs text-slate-500">{t.perNight}</span>
          <span className="sm:hidden text-[11px] text-slate-500">{t.perNightShort}</span>
        </p>
      </div>
    </Link>
  );
}
