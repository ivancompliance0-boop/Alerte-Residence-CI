'use client';

import React, { useEffect, useState } from 'react';
import { SubscriptionPlan } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { formatDate, planLabel } from '../../../lib/format';
import { PageHeader, Loading, Empty, ErrorBox } from '../../../components/ui';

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
      <PageHeader title="Agences" subtitle="Agences et conciergeries inscrites, équipe, annonces et formule" />
      {error ? (
        <ErrorBox message={error} />
      ) : !agencies ? (
        <Loading />
      ) : agencies.length === 0 ? (
        <Empty>Aucune agence inscrite.</Empty>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Agence</th>
                <th className="px-4 py-3">Agrément</th>
                <th className="px-4 py-3">Équipe</th>
                <th className="px-4 py-3">Annonces</th>
                <th className="px-4 py-3">Formule</th>
                <th className="px-4 py-3">Inscription</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agencies.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{a.name}</p>
                    <p className="text-xs text-slate-500">
                      {[a.commune, a.contactEmail, a.contactPhone].filter(Boolean).join(' · ')}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs">{a.agencyLicenseNumber || <span className="text-coast-600 font-semibold">Non renseigné</span>}</td>
                  <td className="px-4 py-3 text-xs">{a.membersCount}</td>
                  <td className="px-4 py-3 text-xs">{a.propertiesCount}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold">{planLabel(a.subscriptionPlan)}</p>
                    {a.entitledUntil && a.subscriptionPlan && <p className="text-slate-500">jusqu&apos;au {formatDate(a.entitledUntil)}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
