'use client';

import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface PublishDeclarationModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  isSubmitting?: boolean;
}

export function PublishDeclarationModal({ open, onCancel, onConfirm, isSubmitting }: PublishDeclarationModalProps) {
  const [accepted, setAccepted] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="glass-panel max-w-md w-full p-6 space-y-5 relative">
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">Déclaration avant publication</h2>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          En publiant cette annonce, je déclare de bonne foi que les informations fournies sont exactes et à jour.
          Je certifie que ce bien respecte les exigences sanitaires et de sécurité applicables en Côte d&apos;Ivoire.
          Je m&apos;engage à retirer immédiatement l&apos;annonce si ces conditions cessaient d&apos;être remplies.
          Alerte Résidence CI décline toute responsabilité en cas de fausse déclaration.
        </p>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          <span>J&apos;ai lu et j&apos;accepte cette déclaration.</span>
        </label>

        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!accepted || isSubmitting}
            className="btn-accent flex-1"
          >
            {isSubmitting ? 'Publication...' : 'Je déclare et je publie'}
          </button>
        </div>
      </div>
    </div>
  );
}
