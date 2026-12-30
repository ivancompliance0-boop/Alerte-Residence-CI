'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CarouselPhoto } from './PhotoCarousel';

interface PhotoLightboxProps {
  photos: CarouselPhoto[];
  title: string;
  startIndex: number;
  onClose: () => void;
}

/** Visionneuse plein écran : la photo s'affiche en grand, avec flèches, clavier, glissement et vignettes. */
export function PhotoLightbox({ photos, title, startIndex, onClose }: PhotoLightboxProps) {
  const count = photos.length;
  const [current, setCurrent] = useState(startIndex);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const go = useCallback((delta: number) => setCurrent((prev) => (prev + delta + count) % count), [count]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [go, onClose]);

  // Rendue directement dans <body> : la visionneuse couvre tout l'écran, en-tête du site compris
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photos — ${title}`}
      className="fixed inset-0 z-[100] bg-slate-950 flex flex-col animate-fade-in"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{title}</p>
          <p className="text-xs text-white/60 tabular-nums">
            {current + 1} / {count}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="w-5 h-5" aria-hidden />
        </button>
      </div>

      <div
        className="relative flex-1 min-h-0 flex items-center justify-center px-2 sm:px-16"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const delta = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) > 40 && count > 1) go(delta < 0 ? 1 : -1);
        }}
      >
        <img
          key={photos[current].url}
          src={photos[current].url}
          alt={`${title} — photo ${current + 1}`}
          className="max-w-full max-h-full object-contain rounded-lg animate-fade-in select-none"
          draggable={false}
          onClick={(e) => e.stopPropagation()}
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(-1);
              }}
              aria-label="Photo précédente"
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(1);
              }}
              aria-label="Photo suivante"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-5 h-5" aria-hidden />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="px-4 py-3 flex gap-2 justify-start sm:justify-center overflow-x-auto" onClick={(e) => e.stopPropagation()}>
          {photos.map((photo, i) => (
            <button
              key={photo.id || photo.url + i}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`Afficher la photo ${i + 1}`}
              aria-current={i === current}
              className={`shrink-0 w-16 h-12 sm:w-20 sm:h-14 rounded-md overflow-hidden transition-opacity ${
                i === current ? 'ring-2 ring-white opacity-100' : 'opacity-50 hover:opacity-90'
              }`}
            >
              <img src={photo.url} alt="" className="w-full h-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
