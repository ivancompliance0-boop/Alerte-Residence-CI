'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, CalendarCheck, CalendarClock, ChevronRight, Home, Mail, Star, Users, Wallet, type LucideIcon } from 'lucide-react';
import { UserRole } from '@alerte-residence/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ROLE_LABELS, formatCfa, formatDate, formatDateTime } from '../../lib/format';
import { paymentLabel, type PaymentRow } from '../../lib/payments';
import { Avatar, ErrorBox, Loading, Money, Stat } from '../../components/ui';

interface Overview {
  users: { total: number; travelers: number; owners: number; agencyStaff: number; newLast7Days: number; suspended: number };
  properties: { total: number; published: number; draft: number; moderated: number };
  bookings: { total: number; pending: number; confirmed: number; completed: number };
  activeSubscribers: number;
  revenue: { totalCfa: number; last30DaysCfa: number };
  todo: { pendingRatings: number; unhandledMessages: number };
  recentUsers: { id: string; fullName: string; email: string; role: UserRole; createdAt: string; organization: { name: string } | null }[];
  recentPayments: PaymentRow[];
  generatedAt: string;
}

function TodoCard({ href, icon: Icon, count, one, many, done }: { href: string; icon: LucideIcon; count: number; one: string; many: string; done: string }) {
  const waiting = count > 0;
  return (
    <Link
      href={href}
      className={`flex items-center gap-3.5 p-4 rounded-2xl border transition-colors ${
        waiting ? 'bg-ivory-50 border-ivory-200 hover:border-ivory-300' : 'bg-white border-slate-200/80 hover:border-slate-300'
      }`}
    >
      <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${waiting ? 'bg-white text-ivory-700' : 'bg-sand-100 text-slate-500'}`}>
        <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="flex-1 min-w-0">
        {waiting ? (
          <>
            <span className="font-display text-2xl leading-none text-slate-900 tabular-nums">{count}</span>{' '}
            <span className="text-sm text-slate-700">{count > 1 ? many : one}</span>
          </>
        ) : (
          <span className="text-sm text-slate-600">{done}</span>
        )}
      </span>
      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
    </Link>
  );
}

export default function VueEnsemblePage() {
  const { operator } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Overview>('/backoffice/overview')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorBox message={error} />;
  if (!data) return <Loading />;

  const firstName = operator?.fullName.split(' ')[0];
  const answered = data.bookings.confirmed + data.bookings.completed;

  return (
    <div className="space-y-7 lg:space-y-9">
      <div>
        <p className="text-sm text-slate-500 first-letter:uppercase">
          {new Date(data.generatedAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="mt-1 text-[1.7rem] leading-tight lg:text-[2.1rem] text-slate-900">Bonjour{firstName ? `, ${firstName}` : ''}</h1>
      </div>

      <section aria-labelledby="a-traiter" className="space-y-3">
        <h2 id="a-traiter" className="text-lg text-slate-900">
          À traiter
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <TodoCard href="/avis" icon={Star} count={data.todo.pendingRatings} one="avis à valider" many="avis à valider" done="Aucun avis en attente" />
          <TodoCard href="/messages" icon={Mail} count={data.todo.unhandledMessages} one="message à traiter" many="messages à traiter" done="Aucun message en attente" />
          <TodoCard
            href="/reservations"
            icon={CalendarClock}
            count={data.bookings.pending}
            one="demande sans réponse de l'hôte"
            many="demandes sans réponse de l'hôte"
            done="Aucune demande en attente"
          />
        </div>
      </section>

      <section aria-labelledby="chiffres" className="space-y-3">
        <h2 id="chiffres" className="text-lg text-slate-900">
          Chiffres clés
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <Stat
            icon={Users}
            label="Comptes inscrits"
            value={data.users.total.toLocaleString('fr-FR')}
            hint={data.users.newLast7Days > 0 ? `+${data.users.newLast7Days} cette semaine` : `${data.users.travelers} voyageurs · ${data.users.owners + data.users.agencyStaff} hôtes`}
          />
          <Stat icon={Home} label="Annonces en ligne" value={data.properties.published.toLocaleString('fr-FR')} hint={`sur ${data.properties.total} annonces`} />
          <Stat
            icon={CalendarCheck}
            label="Demandes de réservation"
            value={data.bookings.total.toLocaleString('fr-FR')}
            hint={`${answered} acceptée${answered > 1 ? 's' : ''} par l'hôte`}
          />
          <Stat icon={BadgeCheck} label="Abonnés payants" value={data.activeSubscribers.toLocaleString('fr-FR')} hint="propriétaires et agences" />
          <Stat icon={Wallet} tone="amber" label="Encaissé au total" value={<Money amount={data.revenue.totalCfa} />} hint="abonnements et mises en avant" />
          <Stat icon={Wallet} tone="amber" label="Encaissé sur 30 jours" value={<Money amount={data.revenue.last30DaysCfa} />} />
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-5">
        <section className="card overflow-hidden" aria-labelledby="inscriptions">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 id="inscriptions" className="text-lg text-slate-900">
              Dernières inscriptions
            </h2>
            <Link href="/utilisateurs" className="text-[13px] text-brand-700 hover:underline">
              Tout voir
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {data.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={u.fullName} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-900 truncate">{u.fullName}</p>
                  <p className="text-xs text-slate-500 truncate">{u.organization?.name ?? ROLE_LABELS[u.role]}</p>
                </div>
                <p className="text-xs text-slate-500 whitespace-nowrap">{formatDate(u.createdAt)}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="card overflow-hidden" aria-labelledby="paiements">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 id="paiements" className="text-lg text-slate-900">
              Derniers encaissements
            </h2>
            <Link href="/paiements" className="text-[13px] text-brand-700 hover:underline">
              Tout voir
            </Link>
          </div>
          {data.recentPayments.length === 0 ? (
            <p className="px-5 pb-6 text-sm text-slate-500">Aucun paiement encaissé pour le moment.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentPayments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900 truncate">{p.payerName ?? 'Compte supprimé'}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {paymentLabel(p)} · {formatDateTime(p.updatedAt)}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-900 tabular-nums whitespace-nowrap">{formatCfa(p.amountCfa)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
