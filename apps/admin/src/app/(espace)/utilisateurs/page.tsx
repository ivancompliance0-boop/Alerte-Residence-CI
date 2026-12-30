'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, RotateCcw, Users } from 'lucide-react';
import { AgencyRole, SubscriptionPlan, UserRole } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { ROLE_LABELS, formatDate, planLabel } from '../../../lib/format';
import { Avatar, Chips, ConfirmSheet, Empty, ErrorBox, Loading, PageHeader, Pagination, SearchBox, StatusPill, type ChipOption } from '../../../components/ui';
import { useToast } from '../../../components/Toast';

interface ManagedUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  commune: string | null;
  agencyRole: AgencyRole | null;
  organization: { id: string; name: string } | null;
  subscriptionPlan: SubscriptionPlan | null;
  entitledUntil: string | null;
  suspendedAt: string | null;
  createdAt: string;
}

interface UsersPage {
  items: ManagedUser[];
  total: number;
  page: number;
  totalPages: number;
}

type RoleFilter = 'all' | UserRole.TRAVELER | UserRole.OWNER | UserRole.AGENCY_STAFF;

const FILTERS: ChipOption<RoleFilter>[] = [
  { value: 'all', label: 'Tous' },
  { value: UserRole.TRAVELER, label: 'Voyageurs' },
  { value: UserRole.OWNER, label: 'Propriétaires' },
  { value: UserRole.AGENCY_STAFF, label: 'Agences' },
];

const typeLabel = (u: ManagedUser) => u.organization?.name ?? ROLE_LABELS[u.role] ?? u.role;

function Plan({ user }: { user: ManagedUser }) {
  if (user.role === UserRole.TRAVELER) return <span className="text-slate-400">—</span>;
  return (
    <>
      <span className="text-slate-900">{planLabel(user.subscriptionPlan)}</span>
      {user.subscriptionPlan && user.entitledUntil && <span className="block text-xs text-slate-500">jusqu&apos;au {formatDate(user.entitledUntil)}</span>}
    </>
  );
}

export default function UtilisateursPage() {
  const notify = useToast();
  const [role, setRole] = useState<RoleFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UsersPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<ManagedUser | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (role !== 'all') params.set('role', role);
    if (query) params.set('q', query);
    let cancelled = false;
    setError(null);
    api<UsersPage>(`/backoffice/users?${params}`)
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [role, query, page]);

  const search = useCallback((q: string) => {
    setQuery(q);
    setPage(1);
  }, []);

  const confirm = async () => {
    if (!target) return;
    const suspend = !target.suspendedAt;
    setBusy(true);
    try {
      const updated = await api<ManagedUser>(`/backoffice/users/${target.id}/suspension`, {
        method: 'PATCH',
        body: JSON.stringify({ suspended: suspend }),
      });
      setData((prev) => prev && { ...prev, items: prev.items.map((u) => (u.id === updated.id ? updated : u)) });
      notify(suspend ? `Compte de ${target.fullName} suspendu` : `Compte de ${target.fullName} réactivé`);
      setTarget(null);
    } catch (e: any) {
      notify(e.message || 'Action impossible.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const action = (u: ManagedUser, className = '') =>
    u.suspendedAt ? (
      <button type="button" onClick={() => setTarget(u)} className={`btn-secondary btn-sm ${className}`}>
        <RotateCcw className="w-3.5 h-3.5" aria-hidden /> Réactiver
      </button>
    ) : (
      <button type="button" onClick={() => setTarget(u)} className={`btn-danger btn-sm ${className}`}>
        <Ban className="w-3.5 h-3.5" aria-hidden /> Suspendre
      </button>
    );

  const status = (u: ManagedUser) => (u.suspendedAt ? <StatusPill tone="red">Suspendu</StatusPill> : <StatusPill tone="green">Actif</StatusPill>);

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Voyageurs, propriétaires et membres d'agence" />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <SearchBox onSearch={search} placeholder="Nom, e-mail ou agence" className="lg:order-2 lg:ml-auto lg:w-80" />
        <Chips
          label="Type de compte"
          options={FILTERS}
          value={role}
          onChange={(value) => {
            setRole(value);
            setPage(1);
          }}
        />
      </div>

      {error ? (
        <ErrorBox message={error} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty icon={Users} title="Aucun compte trouvé">
          {query ? 'Essayez un autre nom ou une autre adresse.' : undefined}
        </Empty>
      ) : (
        <>
          {/* Ordinateur : tableau */}
          <div className="hidden lg:block card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200/80 bg-sand-50/60">
                <tr>
                  <th className="th">Compte</th>
                  <th className="th">Type</th>
                  <th className="th">Formule</th>
                  <th className="th">Inscription</th>
                  <th className="th">Statut</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-sand-50/50 transition-colors">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.fullName} />
                        <div className="min-w-0">
                          <p className="text-slate-900 truncate max-w-[16rem]">{u.fullName}</p>
                          <p className="text-xs text-slate-500 truncate max-w-[16rem]">{[u.email, u.phone].filter(Boolean).join(' · ')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      <span className="text-slate-900">{ROLE_LABELS[u.role] ?? u.role}</span>
                      {u.organization && <span className="block text-xs text-slate-500">{u.organization.name}</span>}
                    </td>
                    <td className="td">
                      <Plan user={u} />
                    </td>
                    <td className="td text-slate-500 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="td">{status(u)}</td>
                    <td className="td text-right">{action(u)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Téléphone : une carte par compte, l'action toujours sous le pouce */}
          <ul className="lg:hidden space-y-3">
            {data.items.map((u) => (
              <li key={u.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <Avatar name={u.fullName} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] text-slate-900 truncate">{u.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    {u.phone && <p className="text-xs text-slate-500">{u.phone}</p>}
                  </div>
                  {status(u)}
                </div>
                <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center gap-3">
                  <p className="min-w-0 flex-1 text-[13px] text-slate-600 truncate">
                    {typeLabel(u)}
                    {u.role !== UserRole.TRAVELER && <span className="text-slate-400"> · {planLabel(u.subscriptionPlan)}</span>}
                  </p>
                  {action(u, 'shrink-0')}
                </div>
              </li>
            ))}
          </ul>

          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} unit={['compte', 'comptes']} onPage={setPage} />
        </>
      )}

      <ConfirmSheet
        open={!!target}
        onClose={() => setTarget(null)}
        title={target?.suspendedAt ? 'Réactiver ce compte ?' : 'Suspendre ce compte ?'}
        confirmLabel={target?.suspendedAt ? 'Réactiver' : 'Suspendre'}
        danger={!target?.suspendedAt}
        busy={busy}
        onConfirm={confirm}
      >
        {target && (
          <>
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-sand-50 border border-sand-200/70">
              <Avatar name={target.fullName} className="bg-white" />
              <div className="min-w-0">
                <p className="text-sm text-slate-900 truncate">{target.fullName}</p>
                <p className="text-xs text-slate-500 truncate">{target.email}</p>
              </div>
            </div>
            <p>
              {target.suspendedAt
                ? 'La personne pourra de nouveau se connecter au site.'
                : 'La personne est déconnectée tout de suite et ne peut plus se connecter. Vous pourrez réactiver le compte à tout moment.'}
            </p>
          </>
        )}
      </ConfirmSheet>
    </>
  );
}
