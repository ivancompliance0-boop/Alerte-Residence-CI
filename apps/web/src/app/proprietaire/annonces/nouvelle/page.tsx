'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Upload,
  X,
} from 'lucide-react';
import { RequireAuth } from '../../../../components/RequireAuth';
import { MapPicker } from '../../../../components/MapPicker';
import { PublishDeclarationModal } from '../../../../components/PublishDeclarationModal';
import { apiRequest } from '../../../../lib/auth/api';
import {
  PropertyType,
  DEFAULT_ABIDJAN_CENTER,
  UserRole,
} from '@alerte-residence/shared';
import { AMENITY_KEYS } from '../../../../lib/amenities';
import { AmenityBadge } from '../../../../components/AmenityBadge';

/** Équipements proposés, plus ceux déjà enregistrés sur l'annonce qui ne sont pas au catalogue. */
const amenityOptions = (selected: string[]) => [...AMENITY_KEYS, ...selected.filter((a) => !AMENITY_KEYS.includes(a))];

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

function NouvelleAnnonceContent() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<PropertyType>(PropertyType.STUDIO);
  const [commune, setCommune] = useState('Cocody');
  const [addressDetails, setAddressDetails] = useState('');
  const [coords, setCoords] = useState({
    latitude: DEFAULT_ABIDJAN_CENTER.latitude,
    longitude: DEFAULT_ABIDJAN_CENTER.longitude,
  });

  const [bedrooms, setBedrooms] = useState(1);
  const [bathrooms, setBathrooms] = useState(1);
  const [maxGuests, setMaxGuests] = useState(2);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [pricePerNightCfa, setPricePerNightCfa] = useState(20000);
  const [cleaningFeeCfa, setCleaningFeeCfa] = useState(0);
  const [minStayNights, setMinStayNights] = useState(1);

  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDeclaration, setShowDeclaration] = useState(false);

  const toggleAmenity = (a: string) => {
    setAmenities((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotoFiles((prev) => [...prev, ...files].slice(0, 8));
  };

  const handleSubmitClick = () => {
    // La déclaration de bonne foi n'est requise que si l'annonce sera effectivement publiée
    // (au moins une photo) ; sans photo, elle reste en brouillon sans passer par cette étape.
    if (photoFiles.length > 0) {
      setShowDeclaration(true);
    } else {
      handleCreate(false);
    }
  };

  const handleCreate = async (publish: boolean) => {
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const property = await apiRequest('/properties', {
        method: 'POST',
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

      // Téléverser les photos
      const token = localStorage.getItem('ar_access_token');
      for (const file of photoFiles) {
        const formData = new FormData();
        formData.append('file', file);
        await fetch(`${API_BASE_URL}/properties/${property.id}/photos`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        });
      }

      if (publish) {
        await apiRequest(`/properties/${property.id}/publish`, {
          method: 'POST',
          body: JSON.stringify({ declarationAccepted: true }),
        });
      }

      router.push('/proprietaire/annonces');
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de la création de l\'annonce.');
      setShowDeclaration(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-enter">
      <div className="pb-5 sm:pb-6 border-b border-slate-200/80">
        <div>
          <h1 className="text-[1.75rem] leading-tight sm:text-4xl text-slate-900 dark:text-white">Nouvelle annonce</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">Étape {step} sur 3</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="glass-panel p-6 sm:p-8 space-y-5">
        {step === 1 && (
          <>
            <div>
              <label className="label-text">Titre de l&apos;annonce *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="Ex: Studio moderne climatisé — Cocody" />
            </div>
            <div>
              <label className="label-text">Description *</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="input-field" placeholder="Décrivez votre bien, ses atouts, son quartier..." />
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
            <button type="button" onClick={() => setStep(2)} disabled={!title || !description} className="btn-primary w-full">
              Suivant : Localisation <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className="label-text">Commune</label>
              <input type="text" value={commune} onChange={(e) => setCommune(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-text">Adresse détaillée</label>
              <input type="text" value={addressDetails} onChange={(e) => setAddressDetails(e.target.value)} className="input-field" placeholder="Ex: Riviera 3, Boulevard de France" />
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
              <button type="button" onClick={() => setStep(1)} className="btn-secondary flex-1">
                <ArrowLeft className="w-4 h-4" /> Précédent
              </button>
              <button type="button" onClick={() => setStep(3)} className="btn-primary flex-1">
                Suivant : Photos <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <label className="label-text">Photos de l&apos;annonce (au moins 1 recommandée)</label>
              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:border-brand-500 transition-colors">
                <Upload className="w-6 h-6 text-slate-400" />
                <span className="text-xs text-slate-500">Cliquez pour ajouter des photos</span>
                <input type="file" accept="image/*" multiple onChange={handlePhotoSelect} className="hidden" />
              </label>
            </div>

            {photoFiles.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {photoFiles.map((file, i) => (
                  <div key={i} className="relative h-16 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/60 text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(2)} className="btn-secondary flex-1">
                <ArrowLeft className="w-4 h-4" /> Précédent
              </button>
              <button type="button" onClick={handleSubmitClick} disabled={isSubmitting} className="btn-accent flex-1">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isSubmitting ? 'Publication...' : 'Publier l\'annonce'}
              </button>
            </div>
          </>
        )}
      </div>

      <PublishDeclarationModal
        open={showDeclaration}
        isSubmitting={isSubmitting}
        onCancel={() => setShowDeclaration(false)}
        onConfirm={() => handleCreate(true)}
      />
    </div>
  );
}

export default function NouvelleAnnoncePage() {
  return (
    <RequireAuth allowedRoles={[UserRole.OWNER, UserRole.AGENCY_STAFF]}>
      <NouvelleAnnonceContent />
    </RequireAuth>
  );
}
