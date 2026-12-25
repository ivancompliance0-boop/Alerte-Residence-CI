'use client';

import React, { useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import { Search, Ban, RotateCcw } from 'lucide-react';
import { UserRole, SubscriptionPlan } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { ROLE_LABELS, formatDate, planLabel } from '../../../lib/format';
import { PageHeader, Loading, Empty, ErrorBox } from '../../../components/ui';

interface ManagedUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  commune: string | null;
  agencyRole: 'manager' | 'staff' | null;
  organization: { id: string; name: string } | null;
  subscriptionPlan: SubscriptionPlan | null;
  entitledUntil: string | null;
  suspendedAt: string | null;
  createdAt: string;
}

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

const ROLE_FILTERS: { value: UserRole | ''; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: UserRole.TRAVELER, label: 'Voyageurs' },
  { value: UserRole.OWNER, label: 'Propriétaires' },
  { value: UserRole.AGENCY_STAFF, label: 'Agences' },
];

export default function UtilisateursPage() {
  const [role, setRole] = useState<UserRole | ''>('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<ManagedUser> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (role) params.set('role', role);
    if (query) params.set('q', query);
    setData(null);
    setError(null);
    api<Page<ManagedUser>>(`/backoffice/users?${params}`)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [page, role, query]);

  useEffect(load, [load]);

  const toggleSuspension = async (user: ManagedUser) => {
    const suspend = !user.suspendedAt;
    if (suspend && !confirm(`Suspendre le compte de ${user.fullName} ? Toutes ses sessions seront fermées.`)) return;
    setBusyId(user.id);
    try {
      const updated = await api<ManagedUser>(`/backoffice/users/${user.id}/suspension`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended: suspend }),
      });
      setData((prev) => prev && { ...prev, items: prev.items.map((u) => (u.id === updated.id ? updated : u)) });
    } catch (e: any) {
      alert(e.message || 'Action impossible.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Voyageurs, propriétaires et agences — formule en cours et statut du compte" />

      <div className="flex flex-wrap items-center gap-2 mb-4">
        {ROLE_FILTERS.map((f) => (
          <button
            key={f.value || 'all'}
            type="button"
            onClick={() => {
              setRole(f.value);
              setPage(1);
            }}
            className={clsx('px-3 py-1.5 rounded-full text-xs font-bold border', role === f.value ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50')}
          >
            {f.label}
          </button>
        ))}
        <form
          className="relative ml-auto w-full sm:w-72"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(search.trim());
            setPage(1);
          }}
        >
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom, email ou agence" className="input-field pl-9" />
        </form>
      </div>

      {error ? (
        <ErrorBox message={error} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty>Aucun compte ne correspond.</Empty>
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Compte</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Formule</th>
                  <th className="px-4 py-3">Inscription</th>
                  <th className="px-4 py-3 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr key={u.id} className={clsx(u.suspendedAt && 'bg-coast-50/40')}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{ROLE_LABELS[u.role]}</p>
                      {u.organization && (
                        <p className="text-slate-500">
                          {u.organization.name} · {u.agencyRole === 'manager' ? 'Manager' : 'Membre'}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.role === UserRole.TRAVELER ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <>
                          <p className="font-semibold">{planLabel(u.subscriptionPlan)}</p>
                          {u.entitledUntil && <p className="text-slate-500">jusqu&apos;au {formatDate(u.entitledUntil)}</p>}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {u.suspendedAt ? (
                          <span className="badge bg-coast-100 text-coast-700">Suspendu</span>
                        ) : (
                          <span className="badge bg-brand-50 text-brand-700">Actif</span>
                        )}
                        <button type="button" disabled={busyId === u.id} onClick={() => toggleSuspension(u)} className={u.suspendedAt ? 'btn-secondary !px-3 !py-1.5 !text-xs' : 'btn-danger'}>
                          {u.suspendedAt ? <RotateCcw className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                          {u.suspendedAt ? 'Réactiver' : 'Suspendre'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-4 text-xs text-slate-500">
            <span>{data.total} compte(s)</span>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary !py-1.5" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Précédent
              </button>
              <span className="self-center">
                Page {data.page} / {Math.max(data.totalPages, 1)}
              </span>
              <button type="button" className="btn-secondary !py-1.5" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Suivant
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
