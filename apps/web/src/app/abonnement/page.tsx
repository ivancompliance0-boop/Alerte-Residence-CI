'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  Building,
  CalendarCheck,
  CalendarClock,
  Check,
  FileBarChart,
  FileSpreadsheet,
  Gift,
  Headset,
  Landmark,
  Loader2,
  Lock,
  Megaphone,
  MessagesSquare,
  Network,
  Phone,
  PhoneCall,
  Receipt,
  Shield,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { PaymentMethod, SubscriptionPlan, UserRole } from '@alerte-residence/shared';
import { useAuth } from '../../lib/auth/context';
import { apiRequest } from '../../lib/auth/api';
import { cn, formatCfa, formatDateOnlyFr } from '../../lib/utils';
import { isValidIvorianNumber, normalizePhone, paymentMethodLabel, PAYMENT_METHODS, PAYMENT_STATUS, type PaymentSummary } from '../../lib/payments';
import { Sheet } from '../../components/Sheet';
import { Field, FormError } from '../../components/FormFields';
import { PaymentMethodPicker } from '../../components/PaymentMethodPicker';

interface PlanFeature {
  icon: LucideIcon;
  label: string;
}

/** Chaque avantage d'une formule est accompagné de son icône. */
const FEATURES = {
  listings: (n: number): PlanFeature => ({ icon: Megaphone, label: `${n} annonces` }),
  requests: { icon: CalendarCheck, label: 'Demandes de réservation' },
  contact: { icon: PhoneCall, label: 'Contact direct avec les voyageurs' },
  availability: { icon: CalendarClock, label: 'Gestion des disponibilités' },
  chat: { icon: MessagesSquare, label: 'Messagerie avec les voyageurs' },
  dashboard: { icon: BarChart3, label: 'Tableau de bord et statistiques' },
  csv: { icon: FileSpreadsheet, label: 'Export CSV' },
  team: { icon: UsersRound, label: 'Équipe d\'agence' },
  multiOwner: { icon: Network, label: 'Gestion multi-propriétaires' },
  report: { icon: FileBarChart, label: 'Rapport hebdomadaire automatique' },
  support: (when: string): PlanFeature => ({ icon: Headset, label: `Support ${when}` }),
} satisfies Record<string, PlanFeature | ((...args: any[]) => PlanFeature)>;

interface Plan {
  id: SubscriptionPlan | 'free';
  name: string;
  subtitle: string;
  monthlyPrice: number;
  icon: LucideIcon;
  popular?: boolean;
  features: PlanFeature[];
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Offre départ',
    subtitle: 'Pour découvrir',
    monthlyPrice: 0,
    icon: Gift,
    features: [FEATURES.listings(3), FEATURES.requests, FEATURES.contact],
  },
  {
    id: SubscriptionPlan.PRO_BASIC_2,
    name: 'Offre Pro',
    subtitle: 'Quelques biens',
    monthlyPrice: 10000,
    icon: Building,
    features: [FEATURES.listings(5), FEATURES.requests, FEATURES.contact, FEATURES.availability, FEATURES.support('à la demande')],
  },
  {
    id: SubscriptionPlan.PRO_ARGENT,
    name: 'Pro Argent',
    subtitle: 'Propriétaires et agences actifs',
    monthlyPrice: 25000,
    icon: Shield,
    popular: true,
    features: [
      FEATURES.listings(15),
      FEATURES.requests,
      FEATURES.contact,
      FEATURES.chat,
      FEATURES.dashboard,
      FEATURES.csv,
      FEATURES.team,
      FEATURES.support('5 j/7'),
    ],
  },
  {
    id: SubscriptionPlan.PRO_GOLDEN,
    name: 'Pro Golden',
    subtitle: 'Agences multi-propriétaires',
    monthlyPrice: 45000,
    icon: Landmark,
    features: [
      FEATURES.listings(30),
      FEATURES.requests,
      FEATURES.contact,
      FEATURES.multiOwner,
      FEATURES.chat,
      FEATURES.dashboard,
      FEATURES.csv,
      FEATURES.report,
      FEATURES.support('7 j/7'),
    ],
  },
];

const DURATIONS = [
  { months: 1, label: '1 mois', discount: '' },
  { months: 6, label: '6 mois', discount: '−10 %' },
  { months: 12, label: '12 mois', discount: '−20 %' },
];

function priceFor(plan: Plan, months: number): number {
  const total = plan.monthlyPrice * months;
  if (months >= 12) return Math.round(total * 0.8);
  if (months >= 6) return Math.round(total * 0.9);
  return total;
}

type TabKey = 'formules' | 'abonnement' | 'paiements';
const TABS: { key: TabKey; label: string; short?: string }[] = [
  { key: 'formules', label: 'Formules' },
  { key: 'abonnement', label: 'Mon abonnement', short: 'Abonnement' },
  { key: 'paiements', label: 'Paiements' },
];

function EspacePro() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const requestedTab = searchParams?.get('onglet') as TabKey | null;
  const tab: TabKey = TABS.some((t) => t.key === requestedTab) ? (requestedTab as TabKey) : 'formules';
  const setTab = (key: TabKey) => router.replace(key === 'formules' ? '/abonnement' : `/abonnement?onglet=${key}`, { scroll: false });

  const [months, setMonths] = useState(1);
  const [currentSub, setCurrentSub] = useState<any | null>(null);
  const [payments, setPayments] = useState<PaymentSummary[] | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);

  useEffect(() => {
    if (!user) {
      setCurrentSub(null);
      setPayments(null);
      return;
    }
    apiRequest('/subscriptions/me')
      .then(setCurrentSub)
      .catch(() => setCurrentSub(null));
    apiRequest<PaymentSummary[]>('/payments/me')
      .then(setPayments)
      .catch(() => setPayments([]));
  }, [user]);

  const activeSubscription = [currentSub?.organizationSubscription, currentSub?.userSubscription].find((s) => s?.status === 'active');
  const activePlanId: Plan['id'] = currentSub?.hasActiveSubscription ? activeSubscription?.plan || currentSub?.organizationPlan || 'free' : 'free';
  const activeUntil: string | null = currentSub?.hasActiveSubscription ? currentSub.organizationEntitledUntil || currentSub.premiumUntil : null;

  const choosePlan = (plan: Plan) => {
    if (!user) {
      router.push('/connexion?redirect=/abonnement');
      return;
    }
    setCheckoutPlan(plan);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 sm:space-y-10">
      <div className="space-y-2 sm:text-center sm:max-w-2xl sm:mx-auto">
        <h1 className="text-[1.9rem] leading-tight sm:text-5xl text-slate-900 text-balance">Espace Pro</h1>
        <p className="text-[15px] text-slate-600 leading-relaxed">
          <span className="sm:hidden">Publiez vos biens, recevez des demandes.</span>
          <span className="hidden sm:inline">Publiez vos annonces, recevez les demandes de réservation et contactez directement les voyageurs.</span>
        </p>
      </div>

      {/* Onglets de l'Espace Pro */}
      <div className="flex sm:justify-center">
        <div role="tablist" aria-label="Espace Pro" className="w-full sm:w-auto grid grid-cols-3 p-1 rounded-full bg-sand-100 border border-sand-200/70 text-[13px] sm:text-sm font-medium">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn('px-3 sm:px-6 py-2.5 rounded-full whitespace-nowrap transition-colors', tab === t.key ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600 hover:text-slate-900')}
            >
              <span className="sm:hidden">{t.short || t.label}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'formules' && <PlansTab months={months} setMonths={setMonths} activePlanId={activePlanId} onChoose={choosePlan} />}
      {tab === 'abonnement' && <SubscriptionTab isLoggedIn={Boolean(user)} activePlanId={activePlanId} activeUntil={activeUntil} onSeePlans={() => setTab('formules')} />}
      {tab === 'paiements' && <PaymentsTab isLoggedIn={Boolean(user)} payments={payments} />}

      <CheckoutSheet plan={checkoutPlan} months={months} setMonths={setMonths} onClose={() => setCheckoutPlan(null)} />
    </div>
  );
}

/* ───────────────────────── Formules ───────────────────────── */

function PlansTab({
  months,
  setMonths,
  activePlanId,
  onChoose,
}: {
  months: number;
  setMonths: (m: number) => void;
  activePlanId: Plan['id'];
  onChoose: (plan: Plan) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const scrollToCard = useCallback((index: number, smooth = true) => {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.clientWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  // Sur téléphone, le carrousel s'ouvre sur la formule la plus choisie
  useEffect(() => {
    const track = trackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;
    const popular = PLANS.findIndex((p) => p.popular);
    scrollToCard(popular, false);
    setCurrent(popular);
  }, [scrollToCard]);

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let nearest = 0;
    let best = Infinity;
    Array.from(track.children).forEach((child, i) => {
      const el = child as HTMLElement;
      const distance = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
      if (distance < best) {
        best = distance;
        nearest = i;
      }
    });
    setCurrent(nearest);
  };

  return (
    <div className="space-y-5 sm:space-y-8">
      <DurationSwitch months={months} setMonths={setMonths} />

      {/* Téléphone : carrousel à faire glisser. Ordinateur : les quatre formules côte à côte. */}
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex lg:grid lg:grid-cols-4 gap-3 lg:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar pt-3 pb-2 scroll-px-4"
      >
        {PLANS.map((plan) => {
          const isCurrent = plan.id === activePlanId;
          const isFree = plan.id === 'free';
          return (
            <article
              key={plan.id}
              className={cn(
                'relative snap-center shrink-0 w-[80%] sm:w-[46%] lg:w-auto flex flex-col rounded-3xl bg-white p-5 sm:p-6 border transition-shadow',
                plan.popular ? 'border-brand-600 shadow-card-hover' : 'border-slate-200/80 shadow-card',
              )}
            >
              {plan.popular && (
                <span className="absolute -top-3 left-5 px-3 py-1 rounded-full bg-brand-700 text-white text-[11px] font-medium">Le plus choisi</span>
              )}
              <div className="flex items-center gap-3">
                <span className={cn('w-10 h-10 rounded-full flex items-center justify-center shrink-0', plan.popular ? 'bg-brand-700 text-white' : 'bg-sand-100 text-slate-600')}>
                  <plan.icon className="w-5 h-5" strokeWidth={1.75} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-medium text-slate-900">{plan.name}</h3>
                  <p className="text-xs text-slate-500 truncate">{plan.subtitle}</p>
                </div>
              </div>

              <p className="mt-5">
                <span className="font-display text-[2rem] leading-none text-slate-900 tabular-nums">{isFree ? 'Gratuit' : formatCfa(priceFor(plan, months))}</span>
                {!isFree && <span className="block text-xs text-slate-500 mt-1.5">pour {months} mois</span>}
                {isFree && <span className="block text-xs text-slate-500 mt-1.5">sans engagement</span>}
              </p>

              <ul className="mt-5 pt-5 border-t border-slate-100 space-y-2.5 text-[13px] text-slate-700 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature.label} className="flex items-start gap-2.5">
                    <feature.icon className="w-4 h-4 text-brand-600 shrink-0 mt-px" strokeWidth={1.75} aria-hidden />
                    <span>{feature.label}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6">
                {isCurrent ? (
                  <span className="flex items-center justify-center gap-1.5 w-full py-3 rounded-xl bg-brand-50 text-brand-800 text-sm font-medium">
                    <Check className="w-4 h-4" aria-hidden /> Formule actuelle
                  </span>
                ) : isFree ? (
                  <span className="block w-full py-3 rounded-xl bg-sand-100 text-slate-500 text-sm text-center">Incluse</span>
                ) : (
                  <button type="button" onClick={() => onChoose(plan)} className={cn('w-full py-3 rounded-xl', plan.popular ? 'btn-primary' : 'btn-secondary')}>
                    Choisir
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="lg:hidden flex justify-center gap-1.5" aria-hidden>
        {PLANS.map((plan, i) => (
          <button
            key={plan.id}
            type="button"
            tabIndex={-1}
            onClick={() => scrollToCard(i)}
            className={cn('h-1.5 rounded-full transition-all', i === current ? 'w-5 bg-brand-700' : 'w-1.5 bg-slate-300')}
          />
        ))}
      </div>

      <p className="flex items-center justify-center gap-2 text-[13px] text-slate-500">
        <Lock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden />
        Paiement par Mobile Money ou carte
      </p>
    </div>
  );
}

function DurationSwitch({ months, setMonths }: { months: number; setMonths: (m: number) => void }) {
  return (
    <div className="flex justify-center">
      <div className="inline-flex p-1 rounded-full bg-white border border-slate-200 text-[13px] font-medium" role="group" aria-label="Durée">
        {DURATIONS.map((d) => (
          <button
            key={d.months}
            type="button"
            aria-pressed={months === d.months}
            onClick={() => setMonths(d.months)}
            className={cn('px-3.5 sm:px-4 py-2 rounded-full transition-colors whitespace-nowrap', months === d.months ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900')}
          >
            {d.label}
            {d.discount && <span className={cn('ml-1.5 text-[11px]', months === d.months ? 'text-ivory-300' : 'text-brand-700')}>{d.discount}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── Paiement (s'ouvre au clic sur « Choisir ») ───────────────────────── */

function CheckoutSheet({ plan, months, setMonths, onClose }: { plan: Plan | null; months: number; setMonths: (m: number) => void; onClose: () => void }) {
  const { user } = useAuth();
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.WAVE);
  const [phone, setPhone] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (plan) {
      setErrorMsg(null);
      setIsPaying(false);
      setPhone((value) => value || user?.phone || '');
    }
  }, [plan, user?.phone]);

  if (!plan || plan.id === 'free') return null;

  const total = priceFor(plan, months);
  const isMobileMoney = PAYMENT_METHODS.find((m) => m.id === method)?.mobileMoney ?? true;
  const needsAgencyName = user?.role === UserRole.AGENCY_STAFF && !user?.organizationId;

  const pay = async () => {
    if (isMobileMoney && !isValidIvorianNumber(phone)) {
      setErrorMsg('Indiquez le numéro Mobile Money à 10 chiffres (ex. 0701020304).');
      return;
    }
    setIsPaying(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ paymentUrl?: string; transactionReference: string }>('/payments/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: plan.id,
          paymentMethod: method,
          phoneNumber: phone ? normalizePhone(phone) : undefined,
          agencyName: needsAgencyName && agencyName ? agencyName : undefined,
          months,
        }),
      });
      // Direction le guichet de paiement ; le retour se fait sur la page de suivi
      window.location.href = res.paymentUrl || `/abonnement/retour?ref=${encodeURIComponent(res.transactionReference)}`;
    } catch (err: any) {
      setErrorMsg(err.message || 'Le paiement n\'a pas pu être lancé.');
      setIsPaying(false);
    }
  };

  return (
    <Sheet
      open
      onClose={isPaying ? () => undefined : onClose}
      title={plan.name}
      subtitle="Paiement de l'abonnement"
      footer={
        <div className="space-y-2.5">
          <button type="button" onClick={pay} disabled={isPaying} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
            {isPaying ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Lock className="w-4 h-4" aria-hidden />}
            {isPaying ? 'Ouverture du guichet…' : `Payer ${formatCfa(total)}`}
          </button>
          <p className="text-xs text-slate-500 text-center">Activation dès la confirmation du paiement.</p>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="rounded-2xl bg-sand-100 p-4 space-y-3">
          <DurationSwitch months={months} setMonths={setMonths} />
          <div className="flex items-baseline justify-between gap-4 pt-1">
            <span className="text-sm text-slate-600">Total</span>
            <span className="font-display text-2xl text-slate-900 tabular-nums">{formatCfa(total)}</span>
          </div>
        </div>

        <FormError>{errorMsg}</FormError>

        <div className="space-y-2">
          <p className="label-text !mb-0">Moyen de paiement</p>
          <PaymentMethodPicker value={method} onChange={setMethod} />
        </div>

        {isMobileMoney && (
          <Field
            label="Numéro Mobile Money"
            icon={Phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0701020304"
          />
        )}

        {needsAgencyName && (
          <Field label="Nom de l'agence" icon={Building} type="text" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder="Riviera Conciergerie" />
        )}
      </div>
    </Sheet>
  );
}

/* ───────────────────────── Mon abonnement ───────────────────────── */

function SignInPrompt({ text }: { text: string }) {
  return (
    <div className="max-w-md mx-auto rounded-3xl bg-white border border-slate-200/80 shadow-card p-6 sm:p-8 text-center space-y-4">
      <p className="text-[15px] text-slate-700">{text}</p>
      <Link href="/connexion?redirect=/abonnement" className="btn-primary w-full sm:w-auto rounded-xl px-8 py-3">
        Se connecter
      </Link>
    </div>
  );
}

function SubscriptionTab({
  isLoggedIn,
  activePlanId,
  activeUntil,
  onSeePlans,
}: {
  isLoggedIn: boolean;
  activePlanId: Plan['id'];
  activeUntil: string | null;
  onSeePlans: () => void;
}) {
  if (!isLoggedIn) return <SignInPrompt text="Connectez-vous pour voir votre abonnement." />;

  const plan = PLANS.find((p) => p.id === activePlanId) || PLANS[0];
  const daysLeft = activeUntil ? Math.max(0, Math.ceil((new Date(activeUntil).getTime() - Date.now()) / 86_400_000)) : null;

  return (
    <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-slate-200/80 shadow-card overflow-hidden">
      <div className="p-5 sm:p-8 bg-brand-900 text-white space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center shrink-0">
              <plan.icon className="w-5 h-5 text-ivory-300" strokeWidth={1.75} aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-xs text-brand-100/80">Formule actuelle</p>
              <p className="font-display text-2xl leading-tight truncate">{plan.name}</p>
            </div>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-ivory-400" aria-hidden /> Active
          </span>
        </div>
        {activeUntil ? (
          <p className="text-sm text-brand-100/90">
            Jusqu&apos;au <span className="text-white font-medium">{formatDateOnlyFr(activeUntil)}</span>
            {daysLeft !== null && ` · ${daysLeft} jour${daysLeft > 1 ? 's' : ''} restant${daysLeft > 1 ? 's' : ''}`}
          </p>
        ) : (
          <p className="text-sm text-brand-100/90">Gratuite, sans date de fin.</p>
        )}
      </div>

      <div className="p-5 sm:p-8 space-y-5">
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-700">
          {plan.features.map((feature) => (
            <li key={feature.label} className="flex items-start gap-2.5">
              <feature.icon className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden />
              <span>{feature.label}</span>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onSeePlans} className="btn-primary w-full sm:w-auto rounded-xl px-6 py-3">
          {plan.id === 'free' ? 'Passer à une formule Pro' : 'Changer ou prolonger'} <ArrowRight className="w-4 h-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── Paiements ───────────────────────── */

function PaymentsTab({ isLoggedIn, payments }: { isLoggedIn: boolean; payments: PaymentSummary[] | null }) {
  if (!isLoggedIn) return <SignInPrompt text="Connectez-vous pour voir vos paiements." />;

  if (payments === null) {
    return <div className="max-w-2xl mx-auto h-40 rounded-3xl bg-sand-100 animate-pulse" />;
  }

  if (payments.length === 0) {
    return (
      <div className="max-w-md mx-auto rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
        <Receipt className="w-6 h-6 text-slate-400 mx-auto" strokeWidth={1.75} aria-hidden />
        <p className="text-sm text-slate-500">Aucun paiement pour le moment.</p>
      </div>
    );
  }

  return (
    <ul className="max-w-2xl mx-auto rounded-3xl bg-white border border-slate-200/80 shadow-card divide-y divide-slate-100 overflow-hidden">
      {payments.map((payment) => {
        const status = PAYMENT_STATUS[payment.status] || PAYMENT_STATUS.pending;
        return (
          <li key={payment.transactionReference}>
            <Link href={`/abonnement/retour?ref=${encodeURIComponent(payment.transactionReference)}`} className="flex items-center gap-4 px-4 sm:px-6 py-4 hover:bg-sand-50 active:bg-sand-100 transition-colors">
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-[15px] text-slate-900 truncate">{payment.label}</p>
                <p className="text-xs text-slate-500 truncate">
                  {formatDateOnlyFr(payment.createdAt)} · {paymentMethodLabel(payment.paymentMethod)}
                </p>
              </div>
              <div className="shrink-0 text-right space-y-1">
                <p className="text-[15px] font-medium text-slate-900 tabular-nums">{formatCfa(payment.amountCfa)}</p>
                <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium', status.tone)}>
                  <span className={cn('w-1.5 h-1.5 rounded-full', status.dot)} aria-hidden />
                  {status.label}
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function AbonnementPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto h-64 rounded-3xl bg-sand-100 animate-pulse" />}>
      <EspacePro />
    </Suspense>
  );
}
