'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, Home, RefreshCw } from 'lucide-react';

export default function HorsLignePage() {
  return (
    <div className="max-w-md mx-auto glass-panel p-8 text-center space-y-6 animate-enter">
      <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-glow-amber">
        <WifiOff className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h1 className="text-2xl sm:text-[1.75rem] leading-tight text-slate-900 dark:text-white">
          Vous êtes hors-ligne
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Aucune connexion internet n&apos;est actuellement détectée. La recherche, la consultation des annonces et la réservation nécessitent une connexion active.
        </p>
      </div>

      <div className="flex flex-col gap-2.5 pt-2">
        <button
          onClick={() => window.location.reload()}
          className="btn-primary w-full"
        >
          <RefreshCw className="w-4 h-4" />
          Réessayer la connexion
        </button>
        <Link href="/" className="btn-secondary w-full">
          <Home className="w-4 h-4" />
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
