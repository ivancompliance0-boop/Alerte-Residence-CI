'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { apiRequest } from '../../../lib/auth/api';
import { formatCfa } from '../../../lib/utils';

function RetourContent() {
  const searchParams = useSearchParams();

  const ref = searchParams?.get('ref') || `ARCI_${Date.now()}`;
  const amount = parseInt(searchParams?.get('amount') || '0', 10);
  const isMock = searchParams?.get('mock') === '1';

  const [simulating, setSimulating] = useState(false);
  const [resultStatus, setResultStatus] = useState<'pending' | 'success' | 'failed'>('pending');
  const [msg, setMsg] = useState<string | null>(null);

  const handleSimulate = async (success: boolean) => {
    setSimulating(true);
    try {
      await apiRequest('/payments/mock/simulate', {
        method: 'POST',
        body: JSON.stringify({
          transactionReference: ref,
          success,
        }),
      });

      setResultStatus(success ? 'success' : 'failed');
      setMsg(
        success
          ? 'Paiement simulé avec succès ! Votre réservation est confirmée.'
          : 'Paiement simulé comme refusé / annulé.',
      );
    } catch (err: any) {
      setMsg(`Erreur : ${err.message}`);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto glass-panel p-8 text-center space-y-6 animate-enter">
      {resultStatus === 'success' ? (
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-glow">
          <CheckCircle2 className="w-10 h-10" />
        </div>
      ) : resultStatus === 'failed' ? (
        <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
          <XCircle className="w-10 h-10" />
        </div>
      ) : (
        <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-950/80 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto shadow-glow">
          <Sparkles className="w-8 h-8 animate-pulse" />
        </div>
      )}

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {resultStatus === 'success' ? 'Réservation Confirmée !' : resultStatus === 'failed' ? 'Paiement Non Validé' : 'Confirmation du Paiement'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {msg || 'Transaction en cours de finalisation avec la passerelle Mobile Money.'}
        </p>
      </div>

      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-left space-y-1.5 font-mono">
        <div className="flex justify-between text-slate-500">
          <span>Référence :</span>
          <span className="font-bold text-slate-800 dark:text-slate-200">{ref}</span>
        </div>
        <div className="flex justify-between text-slate-500">
          <span>Montant :</span>
          <span className="font-bold text-brand-600 dark:text-brand-400">{formatCfa(amount)}</span>
        </div>
      </div>

      {isMock && resultStatus === 'pending' && (
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-3">
          <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
            🧪 Simulateur de Passerelle de Paiement (Dev / Sandbox)
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <button onClick={() => handleSimulate(true)} disabled={simulating} className="btn-primary text-xs">
              {simulating ? <Loader2 className="w-4 h-4 animate-spin" /> : '✓ Simuler un Paiement Réussi'}
            </button>
            <button onClick={() => handleSimulate(false)} disabled={simulating} className="btn-secondary text-xs text-rose-600">
              Simuler un Échec
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link href="/mes-reservations" className="btn-primary w-full sm:w-auto">
          Voir mes réservations
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link href="/" className="btn-secondary w-full sm:w-auto">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}

export default function ReservationRetourPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <RetourContent />
    </Suspense>
  );
}
