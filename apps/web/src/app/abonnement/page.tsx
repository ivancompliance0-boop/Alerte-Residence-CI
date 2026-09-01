'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  CreditCard,
  CheckCircle2,
  Sparkles,
  Shield,
  Building,
  Landmark,
  ArrowRight,
  PhoneCall,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../lib/auth/context';
import { apiRequest } from '../../lib/auth/api';
import { formatCfa, formatDateFr } from '../../lib/utils';
import {
  SubscriptionPlan,
  PaymentMethod,
} from '@alerte-residence/shared';

export default function AbonnementPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(SubscriptionPlan.SYNDIC_RESIDENCE);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.WAVE);
  const [phoneNumber, setPhoneNumber] = useState(user?.phone || '');
  const [organizationName, setOrganizationName] = useState(user?.residenceName || '');
  const [durationMonths, setDurationMonths] = useState(1);

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [currentSub, setCurrentSub] = useState<any | null>(null);

  useEffect(() => {
    if (user) {
      apiRequest('/subscriptions/me')
        .then((data) => setCurrentSub(data))
        .catch(() => {});
    }
  }, [user]);

  const plans = [
    {
      id: SubscriptionPlan.CITIZEN_PREMIUM,
      name: 'Citoyen Premium',
      subtitle: 'Pour les résidents vigilants',
      monthlyPrice: 2000,
      badge: 'Individuel',
      icon: Sparkles,
      color: 'border-slate-300 dark:border-slate-700',
      features: [
        'Suivi prioritaire de vos signalements',
        'Notifications instantanées par SMS / Push',
        'Export de vos attestations de signalement',
        'Support citoyen dédié 7j/7',
      ],
    },
    {
      id: SubscriptionPlan.SYNDIC_RESIDENCE,
      name: 'Syndic & Résidence',
      subtitle: 'Pour les copropriétés & cités',
      monthlyPrice: 25000,
      badge: 'Le plus populaire ⭐',
      icon: Building,
      popular: true,
      color: 'border-brand-500 ring-2 ring-brand-500/20 shadow-glow',
      features: [
        'Gestion centralisée de toute la copropriété',
        'Tableau de bord de résolution & historique des pannes',
        'Affectation directe des interventions aux prestataires',
        'Détection automatique des doublons de signalements',
        'Exports de rapports certifiés pour AG de copropriété',
      ],
    },
    {
      id: SubscriptionPlan.ORGANIZATION_PRO,
      name: 'Entreprise & Prestataire Pro',
      subtitle: 'Pour les entreprises de maintenance',
      monthlyPrice: 65000,
      badge: 'Entreprise',
      icon: Shield,
      color: 'border-slate-300 dark:border-slate-700',
      features: [
        'Multi-résidences et multi-secteurs',
        'Gestion des engagements SLA & escalade d\'urgence',
        'Accès API pour intégration ERP',
        'Jusqu\'à 15 comptes collaborateurs inclus',
        'Rapports d\'activité hebdomadaires automatiques',
      ],
    },
    {
      id: SubscriptionPlan.COLLECTIVITY_INSTITUTION,
      name: 'Mairie & Institution',
      subtitle: 'Pour les collectivités & services publics',
      monthlyPrice: 150000,
      badge: 'Institution',
      icon: Landmark,
      color: 'border-slate-300 dark:border-slate-700',
      features: [
        'Cartographie complète de la commune / voirie',
        'Indicateurs macro de salubrité et d\'éclairage public',
        'Gestion de crise & alertes géociblées de population',
        'Comptes agents municipaux illimités',
        'Accompagnement et revue trimestrielle',
      ],
    },
  ];

  const handleCheckout = async () => {
    if (!user) {
      router.push('/connexion?redirect=/abonnement');
      return;
    }

    if (!phoneNumber && paymentMethod !== PaymentMethod.CARD) {
      setErrorMsg('Veuillez renseigner le numéro Mobile Money pour le prélèvement.');
      return;
    }

    setIsCheckingOut(true);
    setErrorMsg(null);

    try {
      const checkoutRes = await apiRequest('/payments/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: selectedPlan,
          paymentMethod,
          phoneNumber: phoneNumber || undefined,
          organizationName: organizationName || undefined,
          months: durationMonths,
        }),
      });

      if (checkoutRes.paymentUrl && typeof window !== 'undefined') {
        window.location.href = checkoutRes.paymentUrl;
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'initialisation du paiement.');
      setIsCheckingOut(false);
    }
  };

  const currentPlanDetails = plans.find((p) => p.id === selectedPlan) || plans[1];
  let calculatedTotal = currentPlanDetails.monthlyPrice * durationMonths;
  if (durationMonths >= 12) calculatedTotal = Math.round(calculatedTotal * 0.8);
  else if (durationMonths >= 6) calculatedTotal = Math.round(calculatedTotal * 0.9);

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
          Offres &amp; Abonnements
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Une formule adaptée à chaque besoin
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Activez des fonctionnalités avancées de gestion, de conformité SLA et de résolution pour votre résidence ou organisme.
        </p>
      </div>

      {/* Current Active Subscription status if any */}
      {currentSub?.hasActiveSubscription && (
        <div className="glass-card p-6 bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">
              ✓
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                Vous disposez d&apos;un abonnement actif
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Valable jusqu&apos;au <strong>{formatDateFr(currentSub.premiumUntil || currentSub.organizationEntitledUntil)}</strong>
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
            Formule Active
          </span>
        </div>
      )}

      {/* Duration Toggle (1 mois, 6 mois -10%, 12 mois -20%) */}
      <div className="flex justify-center">
        <div className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 inline-flex items-center gap-1">
          {[
            { m: 1, label: '1 mois' },
            { m: 6, label: '6 mois (-10%)' },
            { m: 12, label: '12 mois (-20%) 🔥' },
          ].map((dur) => (
            <button
              key={dur.m}
              type="button"
              onClick={() => setDurationMonths(dur.m)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                durationMonths === dur.m
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {dur.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const Icon = plan.icon;
          const isSelected = selectedPlan === plan.id;
          let price = plan.monthlyPrice * durationMonths;
          if (durationMonths >= 12) price = Math.round(price * 0.8);
          else if (durationMonths >= 6) price = Math.round(price * 0.9);

          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlan(plan.id)}
              className={`glass-card p-6 flex flex-col justify-between cursor-pointer border-2 transition-all group ${
                isSelected
                  ? 'border-brand-500 shadow-glow bg-white dark:bg-slate-900'
                  : 'border-slate-200/80 dark:border-slate-800/80 hover:border-slate-400'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isSelected ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {plan.badge}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{plan.name}</h3>
                  <p className="text-[11px] text-slate-500">{plan.subtitle}</p>
                </div>

                <div className="pt-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                      {formatCfa(price)}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    pour {durationMonths} mois
                  </span>
                </div>

                <ul className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-brand-600 text-white shadow-glow'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {isSelected ? 'Formule sélectionnée ✓' : 'Choisir cette formule'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Checkout Form */}
      <div className="glass-panel p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
        <div className="space-y-1 border-b border-slate-200 dark:border-slate-800 pb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-brand-600" />
            Règlement sécurisé — {currentPlanDetails.name}
          </h2>
          <p className="text-xs text-slate-500">
            Montant total : <strong className="text-slate-900 dark:text-white font-mono">{formatCfa(calculatedTotal)}</strong> pour {durationMonths} mois.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Opérateurs de paiement */}
          <div>
            <label className="label-text">Moyen de paiement (Côte d&apos;Ivoire)</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { id: PaymentMethod.WAVE, label: 'Wave CI', color: 'border-blue-500 bg-blue-50/20' },
                { id: PaymentMethod.ORANGE_MONEY, label: 'Orange Money', color: 'border-orange-500 bg-orange-50/20' },
                { id: PaymentMethod.MTN_MOMO, label: 'MTN MoMo', color: 'border-yellow-500 bg-yellow-50/20' },
                { id: PaymentMethod.MOOV_MONEY, label: 'Moov Money', color: 'border-sky-500 bg-sky-50/20' },
                { id: PaymentMethod.CARD, label: 'Carte Bancaire', color: 'border-slate-500 bg-slate-50/20' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    paymentMethod === m.id
                      ? `${m.color} ring-2 ring-brand-500 shadow-sm`
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <span className="text-xs font-bold block truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Numéro de téléphone */}
          {paymentMethod !== PaymentMethod.CARD && (
            <div>
              <label className="label-text">Numéro Mobile Money (07/05/01...)</label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Ex: 0701020304"
                className="input-field"
              />
            </div>
          )}

          {/* Nom organisation si applicable */}
          {selectedPlan !== SubscriptionPlan.CITIZEN_PREMIUM && (
            <div>
              <label className="label-text">Nom de la Résidence / Syndic / Organisation</label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Ex: Syndic Résidence Les Cocotiers"
                className="input-field"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleCheckout}
          disabled={isCheckingOut}
          className="btn-accent w-full py-3 text-sm"
        >
          {isCheckingOut ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Génération de la session de paiement...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Procéder au paiement de {formatCfa(calculatedTotal)}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
