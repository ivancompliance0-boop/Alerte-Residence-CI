'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  MapPin,
  AlertTriangle,
  Upload,
  CheckCircle2,
  WifiOff,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  Loader2,
  Droplets,
  Zap,
  Building,
  Cone,
  Trash2,
  Shield,
  Volume2,
  Trees,
  Wifi,
  HelpCircle,
} from 'lucide-react';
import { MapPicker } from '../../components/MapPicker';
import { saveToOutbox } from '../../lib/offline/outbox';
import { triggerSync } from '../../lib/offline/sync';
import { apiRequest } from '../../lib/auth/api';
import {
  CategoryCode,
  ReportSeverity,
  DEFAULT_ABIDJAN_CENTER,
  findNearestCommune,
} from '@alerte-residence/shared';

interface PhotoAttachment {
  dataUrl: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export default function SignalerPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryCode>(CategoryCode.EAU_ASSAINISSEMENT);
  const [severity, setSeverity] = useState<ReportSeverity>(ReportSeverity.MEDIUM);
  const [residenceName, setResidenceName] = useState('');
  const [addressDetails, setAddressDetails] = useState('');
  const [commune, setCommune] = useState('Cocody');
  const [coords, setCoords] = useState({
    latitude: DEFAULT_ABIDJAN_CENTER.latitude,
    longitude: DEFAULT_ABIDJAN_CENTER.longitude,
  });

  const [photos, setPhotos] = useState<PhotoAttachment[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const categoriesList = [
    { code: CategoryCode.EAU_ASSAINISSEMENT, label: 'Eau & Assainissement', icon: Droplets },
    { code: CategoryCode.ELECTRICITE_ECLAIRAGE, label: 'Électricité & Éclairage', icon: Zap },
    { code: CategoryCode.GESTION_RESIDENCE, label: 'Gestion Résidence / Syndic', icon: Building },
    { code: CategoryCode.VOIRIE_CHAUSSEE, label: 'Voirie & Chaussée', icon: Cone },
    { code: CategoryCode.ORDURES_DECHETS, label: 'Ordures & Déchets', icon: Trash2 },
    { code: CategoryCode.SECURITE_VOISINAGE, label: 'Sécurité & Voisinage', icon: Shield },
    { code: CategoryCode.NUISANCES_SONORES, label: 'Nuisances Sonores', icon: Volume2 },
    { code: CategoryCode.ESPACES_VERTS, label: 'Espaces Verts', icon: Trees },
    { code: CategoryCode.TELECOM_FIBRE, label: 'Télécoms & Fibre', icon: Wifi },
    { code: CategoryCode.AUTRE, label: 'Autre incident', icon: HelpCircle },
  ];

  // Gestion de la capture / sélection photo avec compression client
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (photos.length >= 4) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          // Compression sur Canvas
          const canvas = document.createElement('canvas');
          const maxDim = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height && width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setPhotos((prev) => [
            ...prev,
            {
              dataUrl: compressedDataUrl,
              filename: file.name.replace(/\.[^/.]+$/, '') + '.jpg',
              mimeType: 'image/jpeg',
              sizeBytes: Math.round((compressedDataUrl.length * 3) / 4),
            },
          ]);
        };
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setErrorMsg('Veuillez renseigner un titre pour le signalement.');
      return;
    }
    if (!description.trim() || description.length < 10) {
      setErrorMsg('La description doit comporter au moins 10 caractères.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Toujours enregistrer en local dans l'outbox IndexedDB d'abord (Offline-First)
      const outboxItem = await saveToOutbox({
        title: title.trim(),
        description: description.trim(),
        category,
        severity,
        location: {
          latitude: coords.latitude,
          longitude: coords.longitude,
          address: addressDetails,
          commune,
          neighborhood: residenceName,
        },
        addressDetails,
        commune,
        residenceName,
        attachments: photos,
      });

      // 2. Si connexion en ligne, déclencher immédiatement la synchronisation
      if (navigator.onLine) {
        await triggerSync();
      }

      setSubmitSuccess({
        clientId: outboxItem.clientId,
        title,
        commune,
        isOnline: navigator.onLine,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue lors de l\'enregistrement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitSuccess) {
    return (
      <div className="max-w-xl mx-auto glass-panel p-8 text-center space-y-6 animate-enter">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-glow">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Signalement Enregistré !
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Votre signalement <strong className="text-brand-600 dark:text-brand-400">&ldquo;{submitSuccess.title}&rdquo;</strong> pour la commune de <strong>{submitSuccess.commune}</strong> a bien été pris en compte.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-left space-y-1.5 font-mono">
          <div className="flex justify-between text-slate-500">
            <span>Réf. Client UUID :</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{submitSuccess.clientId.slice(0, 18)}...</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Mode de transmission :</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              {submitSuccess.isOnline ? 'En direct (Synchronisé)' : 'Hors-ligne (Stocké localement)'}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => router.push('/mes-signalements')}
            className="btn-primary w-full sm:w-auto"
          >
            Voir mes signalements
          </button>
          <button
            onClick={() => {
              setSubmitSuccess(null);
              setStep(1);
              setTitle('');
              setDescription('');
              setPhotos([]);
            }}
            className="btn-secondary w-full sm:w-auto"
          >
            Faire un autre signalement
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Step Header */}
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
            Assistant de signalement
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Déposer une alerte citoyenne
          </h1>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-all ${
                step === s
                  ? 'bg-brand-600 text-white shadow-glow'
                  : step > s
                  ? 'bg-brand-100 text-brand-800 dark:bg-brand-950 dark:text-brand-300'
                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
              }`}
            >
              {step > s ? '✓' : s}
            </div>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1: Catégorie & Gravité */}
      {step === 1 && (
        <div className="glass-panel p-6 sm:p-8 space-y-6 animate-enter">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              1. Choisissez la catégorie de l&apos;incident
            </h2>
            <p className="text-xs text-slate-500">
              Sélectionnez la nature principale du dysfonctionnement constaté.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categoriesList.map((c) => {
              const Icon = c.icon;
              const isSelected = category === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCategory(c.code)}
                  className={`p-3.5 rounded-2xl text-left border flex items-center gap-3 transition-all ${
                    isSelected
                      ? 'bg-brand-50/80 border-brand-500 text-brand-900 dark:bg-brand-950/60 dark:border-brand-500 dark:text-brand-200 shadow-sm'
                      : 'bg-white dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isSelected
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">{c.label}</span>
                </button>
              );
            })}
          </div>

          {/* Niveau de gravité */}
          <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <label className="label-text">Niveau de gravité / urgence</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { val: ReportSeverity.LOW, label: 'Faible', color: 'text-blue-600' },
                { val: ReportSeverity.MEDIUM, label: 'Moyen', color: 'text-amber-600' },
                { val: ReportSeverity.HIGH, label: 'Élevé', color: 'text-orange-600' },
                { val: ReportSeverity.CRITICAL, label: 'Critique', color: 'text-rose-600' },
              ].map((sev) => (
                <button
                  key={sev.val}
                  type="button"
                  onClick={() => setSeverity(sev.val)}
                  className={`py-2 px-1 text-center rounded-xl text-xs font-bold border transition-all ${
                    severity === sev.val
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sev.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button type="button" onClick={() => setStep(2)} className="btn-primary">
              Suivant : Description &amp; Photos
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Description & Photos */}
      {step === 2 && (
        <div className="glass-panel p-6 sm:p-8 space-y-6 animate-enter">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              2. Décrivez le problème &amp; Ajoutez des photos
            </h2>
            <p className="text-xs text-slate-500">
              Des détails précis et une photo facilitent une intervention rapide.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="label-text">Titre du signalement *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Tuyau cassé avec écoulement important devant l'entrée"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Description détaillée *</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Expliquez ce qui s'est passé, depuis quand, et les impacts éventuels sur la circulation ou les résidents..."
                className="input-field"
              />
            </div>

            {/* Photo Capture & Upload */}
            <div className="space-y-2">
              <label className="label-text">Photos / Preuves visuelles (Max 4)</label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {photos.map((p, index) => (
                  <div
                    key={index}
                    className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 group bg-black"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.dataUrl} alt="Aperçu" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white shadow-md hover:bg-rose-700 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {photos.length < 4 && (
                  <label className="aspect-square rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 flex flex-col items-center justify-center p-3 text-center cursor-pointer transition-all bg-slate-50 dark:bg-slate-900/40 hover:bg-brand-50/50">
                    <Camera className="w-6 h-6 text-brand-600 mb-1" />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      Prendre / Choisir photo
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setStep(1)} className="btn-secondary">
              <ArrowLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              type="button"
              onClick={() => {
                if (!title.trim() || description.length < 10) {
                  setErrorMsg('Veuillez compléter le titre et une description d\'au moins 10 caractères.');
                  return;
                }
                setErrorMsg(null);
                setStep(3);
              }}
              className="btn-primary"
            >
              Suivant : Localisation
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Localisation & Validation */}
      {step === 3 && (
        <div className="glass-panel p-6 sm:p-8 space-y-6 animate-enter">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              3. Géolocalisation &amp; Validation
            </h2>
            <p className="text-xs text-slate-500">
              Placez le repère sur la carte pour situer le lieu exact en Côte d&apos;Ivoire.
            </p>
          </div>

          {/* Map Picker Component */}
          <MapPicker
            latitude={coords.latitude}
            longitude={coords.longitude}
            onChange={(res) => {
              setCoords({ latitude: res.latitude, longitude: res.longitude });
              if (res.commune) setCommune(res.commune);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Commune / Ville *</label>
              <input
                type="text"
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
                placeholder="Ex: Cocody, Marcory, Plateau..."
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text">Nom de la Résidence / Cité (optionnel)</label>
              <input
                type="text"
                value={residenceName}
                onChange={(e) => setResidenceName(e.target.value)}
                placeholder="Ex: Résidence Riviera Golf, Bâtiment B"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Repère d&apos;adresse ou détails d&apos;accès</label>
              <input
                type="text"
                value={addressDetails}
                onChange={(e) => setAddressDetails(e.target.value)}
                placeholder="Ex: En face de la pharmacie, carrefour principal..."
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setStep(2)} className="btn-secondary">
              <ArrowLeft className="w-4 h-4" />
              Retour
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="btn-accent"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Confirmer et Envoyer le signalement
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
