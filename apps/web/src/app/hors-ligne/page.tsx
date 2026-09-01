'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, PlusCircle, ListFilter, RefreshCw } from 'lucide-react';
import { triggerSync } from '../../lib/offline/sync';

export default function HorsLignePage() {
  return (
    <div className="max-w-md mx-auto glass-panel p-8 text-center space-y-6 animate-enter">
      <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-glow-amber">
        <WifiOff className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Vous êtes hors-ligne
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Aucune connexion internet n&apos;est actuellement détectée. Pas d&apos;inquiétude : la plateforme continue de fonctionner normalement sur votre appareil.
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-left space-y-2">
        <p className="font-bold text-slate-800 dark:text-slate-200">Ce que vous pouvez faire sans connexion :</p>
        <ul className="space-y-1 text-slate-600 dark:text-slate-400 list-disc list-inside">
          <li>Créer et enregistrer des signalements avec photos</li>
          <li>Consulter vos signalements déjà enregistrés</li>
          <li>Vos alertes seront envoyées dès le retour du réseau</li>
        </ul>
      </div>

      <div className="flex flex-col gap-2.5 pt-2">
        <Link href="/signaler" className="btn-primary w-full">
          <PlusCircle className="w-4 h-4" />
          Créer un signalement hors-ligne
        </Link>
        <Link href="/mes-signalements" className="btn-secondary w-full">
          <ListFilter className="w-4 h-4" />
          Consulter mes alertes locales
        </Link>
        <button
          onClick={() => triggerSync()}
          className="p-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center justify-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Tester la reconnexion
        </button>
      </div>
    </div>
  );
}
