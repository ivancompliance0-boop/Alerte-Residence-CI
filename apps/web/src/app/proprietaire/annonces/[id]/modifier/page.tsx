'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Building2, ArrowLeft, Loader2, Save } from 'lucide-react';
import { RequireAuth } from '../../../../../components/RequireAuth';
import { MapPicker } from '../../../../../components/MapPicker';
import { apiRequest } from '../../../../../lib/auth/api';
import { PropertyType, UserRole } from '@alerte-residence/shared';
import { AMENITY_KEYS } from '../../../../../lib/amenities';
import { AmenityBadge } from '../../../../../components/AmenityBadge';

/** Équipements proposés, plus ceux déjà enregistrés sur l'annonce qui ne sont pas au catalogue. */
const amenityOptions = (selected: string[]) => [...AMENITY_KEYS, ...selected.filter((a) => !AMENITY_KEYS.includes(a))];

function ModifierAnnonceContent() {
  const router = useRouter();
  const params = useParams();
  const propertyId = params.id as string;

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<PropertyType>(PropertyType.STUDIO);
  const [commune, setCommune] = useState('');
  const [addressDetails, setAddressDetails] = useState('');
  const [coords, setCoords] = useState({ latitude: 5.3484, longitude: -4.027 });

  const [bedrooms, setBedrooms] = useState(1);
  const [bathrooms, setBathrooms] = useState(1);
  const [maxGuests, setMaxGuests] = useState(2);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [pricePerNightCfa, setPricePerNightCfa] = useState(20000);
  const [cleaningFeeCfa, setCleaningFeeCfa] = useState(0);
  const [minStayNights, setMinStayNights] = useState(1);

  useEffect(() => {
    apiRequest(`/properties/${propertyId}`)
      .then((p) => {
        setTitle(p.title || '');
        setDescription(p.description || '');
        setType(p.type);
        setCommune(p.commune || '');
        setAddressDetails(p.addressDetails || '');
        setCoords({ latitude: p.location?.latitude ?? 5.3484, longitude: p.location?.longitude ?? -4.027 });
        setBedrooms(p.bedrooms ?? 1);
        setBathrooms(p.bathrooms ?? 1);
        setMaxGuests(p.maxGuests ?? 2);
        setAmenities(p.amenities || []);
        setPricePerNightCfa(p.pricePerNightCfa ?? 20000);
        setCleaningFeeCfa(p.cleaningFeeCfa ?? 0);
        setMinStayNights(p.minStayNights ?? 1);
      })
      .catch((err: any) => setErrorMsg(err.message || 'Annonce introuvable.'))
      .finally(() => setIsLoading(false));
  }, [propertyId]);

  const toggleAmenity = (a: string) => {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await apiRequest(`/properties/${propertyId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          description,
          type,
          commune,
          addressDetails: addressDetails || undefined,
          location: { latitude: coords.latitude, longitude: coords.longitude },
          bedrooms,
          bathrooms,
          maxGuests,
          amenities,
          pricePerNightCfa,
          cleaningFeeCfa,
          minStayNights,
        }),
      });
      router.push('/proprietaire/annonces');
    } catch (err: any) {
      setErrorMsg(err.message || "Échec de la mise à jour de l'annonce.");
    } finally {
      setIsSaving(false);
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
    <div className="max-w-2xl mx-auto space-y-6 animate-enter">
      <div className="pb-5 sm:pb-6 border-b border-slate-200/80">
        <div>
          <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Modifier l&apos;annonce</h1>
          <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-1.5">Les modifications sont visibles immédiatement si l&apos;annonce est publiée</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="glass-panel p-6 sm:p-8 space-y-5">
        <div>
          <label className="label-text">Titre de l&apos;annonce *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="label-text">Description *</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="input-field" />
        </div>
        <div>
          <label className="label-text">Type de bien</label>
          <select value={type} onChange={(e) => setType(e.target.value as PropertyType)} className="input-field">
            <option value={PropertyType.STUDIO}>Studio</option>
            <option value={PropertyType.APPARTEMENT}>Appartement</option>
            <option value={PropertyType.VILLA}>Villa</option>
            <option value={PropertyType.CHAMBRE_MEUBLEE}>Chambre meublée</option>
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="label-text">Chambres</label>
            <input type="number" min={0} value={bedrooms} onChange={(e) => setBedrooms(parseInt(e.target.value, 10) || 0)} className="input-field" />
          </div>
          <div>
            <label className="label-text">Sdb</label>
            <input type="number" min={0} value={bathrooms} onChange={(e) => setBathrooms(parseInt(e.target.value, 10) || 0)} className="input-field" />
          </div>
          <div>
            <label className="label-text">Voyageurs max</label>
            <input type="number" min={1} value={maxGuests} onChange={(e) => setMaxGuests(parseInt(e.target.value, 10) || 1)} className="input-field" />
          </div>
        </div>
        <div>
          <label className="label-text">Équipements</label>
          <div className="flex flex-wrap gap-1.5">
            {amenityOptions(amenities).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => toggleAmenity(a)}
                className={`px-3 py-1.5 rounded-lg border transition-colors ${
                  amenities.includes(a)
                    ? 'bg-brand-50 border-brand-500 text-brand-800 dark:bg-brand-950 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <AmenityBadge amenityKey={a} compact />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label-text">Commune</label>
          <input type="text" value={commune} onChange={(e) => setCommune(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="label-text">Adresse détaillée</label>
          <input type="text" value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} className="input-field" />
        </div>
        <MapPicker
          latitude={coords.latitude}
          longitude={coords.longitude}
          onChange={(c) => {
            setCoords({ latitude: c.latitude, longitude: c.longitude });
            setCommune(c.commune);
          }}
        />
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="label-text">Prix / nuit (FCFA)</label>
            <input type="number" min={1000} value={pricePerNightCfa} onChange={(e) => setPricePerNightCfa(parseInt(e.target.value, 10) || 0)} className="input-field" />
          </div>
          <div>
            <label className="label-text">Frais de ménage</label>
            <input type="number" min={0} value={cleaningFeeCfa} onChange={(e) => setCleaningFeeCfa(parseInt(e.target.value, 10) || 0)} className="input-field" />
          </div>
          <div>
            <label className="label-text">Séjour min. (nuits)</label>
            <input type="number" min={1} value={minStayNights} onChange={(e) => setMinStayNights(parseInt(e.target.value, 10) || 1)} className="input-field" />
          </div>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => router.push('/proprietaire/annonces')} className="btn-secondary flex-1">
            <ArrowLeft className="w-4 h-4" /> Annuler
          </button>
          <button type="button" onClick={handleSave} disabled={isSaving || !title || !description} className="btn-primary flex-1">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Enregistrement...' : 'Enregistrer les modifications'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ModifierAnnoncePage() {
  return (
    <RequireAuth allowedRoles={[UserRole.OWNER, UserRole.AGENCY_STAFF]}>
      <ModifierAnnonceContent />
    </RequireAuth>
  );
}
