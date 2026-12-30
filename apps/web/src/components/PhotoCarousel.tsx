'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';

export interface CarouselPhoto {
  id?: string;
  url: string;
}

interface PhotoCarouselProps {
  photos: CarouselPhoto[];
  alt: string;
  /** Classes de taille du cadre, par ex. `aspect-[4/3]`. */
  className?: string;
  /** Durée d'affichage de chaque photo. */
  intervalMs?: number;
  /** Décalage du premier changement, pour que les cartes voisines ne tournent pas toutes en même temps. */
  startDelayMs?: number;
  /** Appelé au clic sur la photo (ouverture en grand). Sans lui, le clic est laissé au lien parent. */
  onOpen?: (index: number) => void;
  /** Informe le parent de la photo affichée (vignettes synchronisées). */
  onIndexChange?: (index: number) => void;
  /** Photo imposée par le parent (clic sur une vignette). */
  index?: number;
  priority?: boolean;
}

/**
 * Diaporama de photos qui défile tout seul, en fondu, tant qu'il est visible à l'écran.
 * Il continue pendant qu'on regarde la carte, sans rien cliquer. Flèches au survol, glissement du doigt sur mobile, points de repère en bas.
 * Le défilement automatique est coupé pour les personnes qui ont demandé moins d'animations.
 */
export function PhotoCarousel({
  photos,
  alt,
  className = 'aspect-[4/3]',
  intervalMs = 3800,
  startDelayMs = 0,
  onOpen,
  onIndexChange,
  index,
  priority = false,
}: PhotoCarouselProps) {
  const count = photos.length;
  const [current, setCurrent] = useState(0);
  const [loadedUpTo, setLoadedUpTo] = useState(priority ? 1 : 0);
  const [failed, setFailed] = useState<Record<number, boolean>>({});
  const [isVisible, setIsVisible] = useState(false);
  const [restartKey, setRestartKey] = useState(0);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const swiped = useRef(false);

  /** Changement demandé par la personne (flèche, glissement, vignette) : la minuterie repart de zéro. */
  const goTo = useCallback(
    (next: number) => {
      if (count === 0) return;
      setCurrent(((next % count) + count) % count);
      setRestartKey((k) => k + 1);
    },
    [count],
  );

  // Prévient le parent et prépare la photo suivante
  useEffect(() => {
    onIndexChange?.(current);
    setLoadedUpTo((prev) => Math.max(prev, Math.min(count - 1, current + 1)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, count]);

  // Photo imposée par le parent
  useEffect(() => {
    if (typeof index === 'number' && index !== current) goTo(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Ne tourne que lorsqu'il est à l'écran
  useEffect(() => {
    const node = frameRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Précharge la photo suivante dès que le diaporama est visible
  useEffect(() => {
    if (isVisible) setLoadedUpTo((prev) => Math.max(prev, Math.min(count - 1, 1)));
  }, [isVisible, count]);

  // Défilement automatique
  useEffect(() => {
    if (count < 2 || !isVisible) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let interval: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setCurrent((prev) => (prev + 1) % count);
    };
    // Le décalage de départ ne sert qu'au premier passage
    const start = setTimeout(
      () => {
        interval = setInterval(tick, intervalMs);
      },
      restartKey === 0 ? startDelayMs : 0,
    );

    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
  }, [count, isVisible, intervalMs, startDelayMs, restartKey]);

  const step = (delta: number) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    goTo(current + delta);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    swiped.current = false;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40 && count > 1) {
      swiped.current = true;
      goTo(current + (delta < 0 ? 1 : -1));
    }
  };
  const onClick = (e: React.MouseEvent) => {
    // Un glissement du doigt ne doit ni ouvrir la photo ni suivre le lien de la carte
    if (swiped.current) {
      e.preventDefault();
      e.stopPropagation();
      swiped.current = false;
      return;
    }
    if (onOpen) {
      e.preventDefault();
      onOpen(current);
    }
  };

  if (count === 0) {
    return (
      <div className={`${className} w-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400`}>
        <ImageOff className="w-7 h-7" strokeWidth={1.5} aria-hidden />
      </div>
    );
  }

  return (
    <div
      ref={frameRef}
      className={`${className} group/carousel relative w-full overflow-hidden bg-slate-100 dark:bg-slate-800 ${onOpen ? 'cursor-zoom-in' : ''}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onClick={onClick}
      aria-roledescription="carrousel"
      aria-label={`${alt} — photo ${current + 1} sur ${count}`}
    >
      {photos.map((photo, i) =>
        i <= loadedUpTo && !failed[i] ? (
          <img
            key={photo.id || photo.url + i}
            src={photo.url}
            alt={i === current ? alt : ''}
            aria-hidden={i !== current}
            loading={priority && i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
            onError={() => setFailed((prev) => ({ ...prev, [i]: true }))}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out ${
              i === current ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : null,
      )}

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={step(-1)}
            aria-label="Photo précédente"
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-800 shadow-sm flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-white"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={step(1)}
            aria-label="Photo suivante"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-800 shadow-sm flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-white"
          >
            <ChevronRight className="w-4 h-4" aria-hidden />
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent" />
          <div className="pointer-events-none absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
            {photos.slice(0, 8).map((photo, i) => (
              <span
                key={photo.id || i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === current % 8 ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
