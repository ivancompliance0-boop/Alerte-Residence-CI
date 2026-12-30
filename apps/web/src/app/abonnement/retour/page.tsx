'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Check, Loader2, RefreshCw, X } from 'lucide-react';
import { apiRequest } from '../../../lib/auth/api';
import { useAuth } from '../../../lib/auth/context';
import { RequireAuth } from '../../../components/RequireAuth';
import { formatCfa, formatDateOnlyFr } from '../../../lib/utils';
import { paymentMethodLabel, type PaymentSummary } from '../../../lib/payments';

/** Intervalle entre deux vérifications et durée maximale de l'attente automatique. */
const POLL_MS = 3500;
const MAX_WAIT_MS = 3 * 60 * 1000;

/**
 * Écran de suivi d'un paiement.
 * L'état affiché vient toujours du serveur, qui le tient de la notification (webhook)
 * de l'agrégateur de paiement : l'écran interroge le serveur jusqu'à la décision finale.
 */
function PaymentTracker() {
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  const reference = searchParams?.get('ref') || '';
  const isMock = searchParams?.get('mock') === '1';

  const [payment, setPayment] = useState<PaymentSummary | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const startedAt = useRef(Date.now());
  const settled = useRef(false);

  const check = useCallback(async () => {
    if (!reference) {
      setNotFound(true);
      return true;
    }
    try {
      const data = await apiRequest<PaymentSummary>(`/payments/${encodeURIComponent(reference)}`);
      setPayment(data);
      setNotFound(false);
      if (data.status !== 'pending') {
        if (!settled.current) {
          settled.current = true;
          if (data.status === 'success') refreshUser().catch(() => undefined);
        }
        return true;
      }
    } catch (err: any) {
      if (err?.status === 404 || err?.status === 403) {
        setNotFound(true);
        return true;
      }
      // Coupure réseau passagère : on réessaie au prochain passage
    }
    return false;
  }, [reference, refreshUser]);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    startedAt.current = Date.now();
    setTimedOut(false);

    const loop = async () => {
      const done = await check();
      if (stopped || done) return;
      if (Date.now() - startedAt.current > MAX_WAIT_MS) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(loop, POLL_MS);
    };
    loop();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [check]);

  const retry = () => {
    startedAt.current = Date.now();
    setTimedOut(false);
    check();
  };

  const simulate = async (success: boolean) => {
    setSimulating(true);
    try {
      await apiRequest('/payments/mock/simulate', {
        method: 'POST',
        body: JSON.stringify({ transactionReference: reference, success }),
      });
      await check();
    } catch {
      // l'état affiché reste celui du serveur
    } finally {
      setSimulating(false);
    }
  };

  if (notFound) {
    return (
      <Card>
        <StatusIcon state="failed" />
        <h1 className="text-2xl text-slate-900">Paiement introuvable</h1>
        <p className="text-[15px] text-slate-600">Ce paiement n&apos;existe pas ou n&apos;est pas rattaché à votre compte.</p>
        <Link href="/abonnement?onglet=paiements" className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
          Voir mes paiements
        </Link>
      </Card>
    );
  }

  if (!payment) {
    return (
      <Card>
        <StatusIcon state="pending" />
        <h1 className="text-2xl text-slate-900">Vérification…</h1>
      </Card>
    );
  }

  const isBoost = payment.kind === 'boost';
  const state = payment.status === 'cancelled' ? 'failed' : payment.status;

  const title =
    payment.status === 'success'
      ? 'Paiement confirmé'
      : payment.status === 'cancelled'
        ? 'Paiement annulé'
        : payment.status === 'failed'
          ? 'Paiement refusé'
          : 'En attente de confirmation';

  const message =
    payment.status === 'success'
      ? isBoost
        ? 'Votre annonce est mise en avant.'
        : payment.validUntil
          ? `Votre formule est active jusqu'au ${formatDateOnlyFr(payment.validUntil)}.`
          : 'Votre formule est active.'
      : payment.status === 'pending'
        ? timedOut
          ? 'La confirmation tarde. Si vous avez validé le paiement, elle arrivera sous peu : rien ne sera débité deux fois.'
          : 'Validez le paiement sur votre téléphone. Cet écran se met à jour tout seul.'
        : payment.errorMessage || 'Aucun montant n\'a été encaissé.';

  return (
    <Card>
      <StatusIcon state={state} />
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl text-slate-900 text-balance">{title}</h1>
        <p className="text-[15px] text-slate-600 leading-relaxed" aria-live="polite">
          {message}
        </p>
      </div>

      <dl className="rounded-2xl bg-sand-100 divide-y divide-sand-200/80 text-sm text-left">
        <Line label={isBoost ? 'Achat' : 'Formule'} value={payment.label} />
        <Line label="Montant" value={formatCfa(payment.amountCfa)} strong />
        <Line label="Moyen" value={paymentMethodLabel(payment.paymentMethod)} />
        <Line label="Référence" value={payment.transactionReference} mono />
      </dl>

      {payment.status === 'pending' && isMock && (
        <div className="rounded-2xl border border-dashed border-slate-300 p-4 space-y-3 text-left">
          <p className="text-[13px] text-slate-500">Mode test : simulez la réponse de l&apos;agrégateur.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => simulate(true)} disabled={simulating} className="btn-primary py-3 rounded-xl">
              {simulating ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : 'Accepter'}
            </button>
            <button type="button" onClick={() => simulate(false)} disabled={simulating} className="btn-secondary py-3 rounded-xl">
              Refuser
            </button>
          </div>
        </div>
      )}

      {payment.status === 'pending' && timedOut && (
        <button type="button" onClick={retry} className="btn-secondary w-full py-3.5 rounded-xl text-[15px]">
          <RefreshCw className="w-4 h-4" aria-hidden /> Vérifier à nouveau
        </button>
      )}

      {payment.status === 'success' && (
        <Link href={isBoost ? '/proprietaire/annonces' : '/proprietaire/annonces/nouvelle'} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
          {isBoost ? 'Voir mes annonces' : 'Publier une annonce'} <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      )}

      {(payment.status === 'failed' || payment.status === 'cancelled') && (
        <Link href={isBoost ? '/proprietaire/annonces' : '/abonnement'} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
          Réessayer
        </Link>
      )}

      <Link href="/abonnement?onglet=paiements" className="block text-sm text-slate-500 hover:text-slate-900">
        Voir mes paiements
      </Link>
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="max-w-md mx-auto rounded-3xl bg-white border border-slate-200/80 shadow-card p-6 sm:p-8 text-center space-y-6 animate-enter">{children}</div>;
}

function StatusIcon({ state }: { state: 'pending' | 'success' | 'failed' }) {
  if (state === 'success') {
    return (
      <span className="w-16 h-16 rounded-full bg-brand-600 text-white flex items-center justify-center mx-auto">
        <Check className="w-8 h-8" strokeWidth={2} aria-hidden />
      </span>
    );
  }
  if (state === 'failed') {
    return (
      <span className="w-16 h-16 rounded-full bg-coast-50 text-coast-600 flex items-center justify-center mx-auto">
        <X className="w-8 h-8" strokeWidth={2} aria-hidden />
      </span>
    );
  }
  return (
    <span className="relative w-16 h-16 flex items-center justify-center mx-auto">
      <span className="absolute inset-0 rounded-full border-[3px] border-sand-200" aria-hidden />
      <span className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-brand-600 animate-spin" aria-hidden />
      <span className="w-2 h-2 rounded-full bg-brand-600" aria-hidden />
    </span>
  );
}

function Line({ label, value, strong, mono }: { label: string; value: string; strong?: boolean; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3">
      <dt className="text-slate-500 shrink-0">{label}</dt>
      <dd className={`min-w-0 truncate text-right ${strong ? 'font-medium text-slate-900' : 'text-slate-800'} ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  );
}

export default function PaymentReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <RequireAuth>
        <PaymentTracker />
      </RequireAuth>
    </Suspense>
  );
}
