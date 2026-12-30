'use client';

import React, { useEffect, useState } from 'react';
import { Building2, Home, Users } from 'lucide-react';
import { SubscriptionPlan } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { formatDate, planLabel } from '../../../lib/format';
import { Avatar, Empty, ErrorBox, Loading, PageHeader, StatusPill } from '../../../components/ui';

interface Agency {
  id: string;
  name: string;
  commune: string | null;
  contactEmail: string;
  contactPhone: string | null;
  agencyLicenseNumber: string | null;
  subscriptionPlan: SubscriptionPlan | null;
  entitledUntil: string | null;
  membersCount: number;
  propertiesCount: number;
  createdAt: string;
}

const license = (a: Agency) =>
  a.agencyLicenseNumber ? <StatusPill tone="green">Agrément {a.agencyLicenseNumber}</StatusPill> : <StatusPill tone="amber">Agrément non renseigné</StatusPill>;

export default function AgencesPage() {
  const [agencies, setAgencies] = useState<Agency[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Agency[]>('/backoffice/organizations')
      .then(setAgencies)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <PageHeader title="Agences" subtitle="Agences et conciergeries inscrites" />
      {error ? (
        <ErrorBox message={error} />
      ) : !agencies ? (
        <Loading />
      ) : agencies.length === 0 ? (
        <Empty icon={Building2} title="Aucune agence inscrite" />
      ) : (
        <>
          <div className="hidden lg:block card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200/80 bg-sand-50/60">
                <tr>
                  <th className="th">Agence</th>
                  <th className="th">Agrément</th>
                  <th className="th">Équipe</th>
                  <th className="th">Annonces</th>
                  <th className="th">Formule</th>
                  <th className="th">Inscription</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agencies.map((a) => (
                  <tr key={a.id} className="hover:bg-sand-50/50 transition-colors">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={a.name} />
                        <div className="min-w-0">
                          <p className="text-slate-900">{a.name}</p>
                          <p className="text-xs text-slate-500">{[a.commune, a.contactEmail, a.contactPhone].filter(Boolean).join(' · ')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td">{license(a)}</td>
                    <td className="td tabular-nums">{a.membersCount}</td>
                    <td className="td tabular-nums">{a.propertiesCount}</td>
                    <td className="td">
                      <span className="text-slate-900">{planLabel(a.subscriptionPlan)}</span>
                      {a.entitledUntil && a.subscriptionPlan && <span className="block text-xs text-slate-500">jusqu&apos;au {formatDate(a.entitledUntil)}</span>}
                    </td>
                    <td className="td text-slate-500 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="lg:hidden space-y-3">
            {agencies.map((a) => (
              <li key={a.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={a.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] text-slate-900">{a.name}</p>
                    <p className="text-xs text-slate-500 truncate">{a.contactEmail}</p>
                    <p className="text-xs text-slate-500">{[a.commune, a.contactPhone].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                <div className="mt-3">{license(a)}</div>
                <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center gap-4 text-[13px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-slate-400" strokeWidth={1.75} aria-hidden /> {a.membersCount}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Home className="w-4 h-4 text-slate-400" strokeWidth={1.75} aria-hidden /> {a.propertiesCount}
                  </span>
                  <span className="ml-auto text-slate-900">{planLabel(a.subscriptionPlan)}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
