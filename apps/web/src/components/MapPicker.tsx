'use client';

import React, { useEffect, useState } from 'react';
import { MapPin, Navigation, Compass, AlertTriangle } from 'lucide-react';
import { CI_COMMUNES, DEFAULT_ABIDJAN_CENTER, findNearestCommune } from '@alerte-residence/shared';

interface MapPickerProps {
  latitude: number;
  longitude: number;
  onChange: (coords: { latitude: number; longitude: number; commune: string }) => void;
  interactive?: boolean;
  className?: string;
}

export function MapPicker({
  latitude,
  longitude,
  onChange,
  interactive = true,
  className = 'h-72 w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-inner',
}: MapPickerProps) {
  const [isClient, setIsClient] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleCommuneSelect = (communeName: string) => {
    const found = CI_COMMUNES.find((c) => c.name === communeName);
    if (found) {
      onChange({
        latitude: found.lat,
        longitude: found.lng,
        commune: found.name,
      });
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('La géolocalisation n\'est pas supportée par votre navigateur.');
      return;
    }

    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const commune = findNearestCommune(lat, lng);
        onChange({
          latitude: lat,
          longitude: lng,
          commune,
        });
      },
      (err) => {
        setLocating(false);
        setGeoError('Impossible de récupérer votre position GPS (autorisation refusée ou signal faible).');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  if (!isClient) {
    return (
      <div className={`bg-slate-100 dark:bg-slate-900 animate-pulse flex items-center justify-center ${className}`}>
        <p className="text-sm text-slate-400 flex items-center gap-2">
          <Compass className="w-4 h-4 animate-spin" /> Chargement de la carte d&apos;Abidjan...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <MapPin className="w-4 h-4 text-brand-600" />
          <span>
            GPS : <strong>{latitude.toFixed(4)}</strong>, <strong>{longitude.toFixed(4)}</strong>
          </span>
        </div>

        {interactive && (
          <button
            type="button"
            onClick={handleGetCurrentLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-50 hover:bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:hover:bg-brand-900 dark:text-brand-300 border border-brand-200 dark:border-brand-800 transition-colors"
          >
            <Navigation className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Localisation en cours...' : 'Ma position actuelle (GPS)'}
          </button>
        )}
      </div>

      {geoError && (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50 text-amber-800 text-xs dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
          <span>{geoError}</span>
        </div>
      )}

      <div className={`relative ${className}`}>
        {/* Simple and robust interactive map integration */}
        <iframe
          title="Carte de localisation"
          width="100%"
          height="100%"
          frameBorder="0"
          scrolling="no"
          marginHeight={0}
          marginWidth={0}
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${longitude - 0.015}%2C${latitude - 0.015}%2C${longitude + 0.015}%2C${latitude + 0.015}&layer=mapnik&marker=${latitude}%2C${longitude}`}
          className="w-full h-full rounded-2xl"
        />

        <div className="absolute bottom-2 right-2 z-10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] shadow-md border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
          © OpenStreetMap
        </div>
      </div>

      {interactive && (
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Sélection rapide par commune / zone :
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CI_COMMUNES.slice(0, 10).map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => handleCommuneSelect(c.name)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
