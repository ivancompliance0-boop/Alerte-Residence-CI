'use client';

import React, { useState } from 'react';
import { Images } from 'lucide-react';
import { PhotoCarousel, type CarouselPhoto } from './PhotoCarousel';
import { PhotoLightbox } from './PhotoLightbox';

/**
 * Galerie de la fiche d'un bien : grande photo qui défile toute seule, vignettes,
 * et ouverture en plein écran au clic.
 */
export function PhotoGallery({ photos, title }: { photos: CarouselPhoto[]; title: string }) {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | undefined>(undefined);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <div className="space-y-2.5">
      <div className="relative -mx-4 -mt-6 sm:mx-0 sm:mt-0 sm:rounded-3xl overflow-hidden">
        <PhotoCarousel
          photos={photos}
          alt={title}
          className="aspect-[4/3] sm:aspect-[16/10]"
          intervalMs={4500}
          index={selected}
          onIndexChange={setCurrent}
          onOpen={photos.length > 0 ? setLightboxIndex : undefined}
          priority
        />
        {photos.length > 0 && (
          <button
            type="button"
            onClick={() => setLightboxIndex(current)}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-slate-800 text-xs font-medium shadow-sm hover:bg-white transition-colors"
          >
            <Images className="w-3.5 h-3.5" aria-hidden />
            {photos.length > 1 ? `Voir les ${photos.length} photos` : 'Agrandir la photo'}
          </button>
        )}
      </div>

      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-1 -m-1 no-scrollbar">
          {photos.map((photo, i) => (
            <button
              key={photo.id || photo.url + i}
              type="button"
              onClick={() => setSelected(i)}
              onDoubleClick={() => setLightboxIndex(i)}
              aria-label={`Afficher la photo ${i + 1}`}
              aria-current={i === current}
              className={`shrink-0 w-20 sm:w-28 aspect-[4/3] rounded-xl overflow-hidden transition-all ${
                i === current
                  ? 'ring-2 ring-brand-600 ring-offset-2 ring-offset-[#FBF9F4] dark:ring-offset-slate-950'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <img src={photo.url} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <PhotoLightbox photos={photos} title={title} startIndex={lightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}
    </div>
  );
}
