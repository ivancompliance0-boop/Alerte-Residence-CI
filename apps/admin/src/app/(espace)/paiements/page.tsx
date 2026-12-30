'use client';

import React, { useEffect, useState } from 'react';
import { CircleAlert, Clock, Wallet } from 'lucide-react';
import { PaymentStatus } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS, formatCfa, formatDateTime } from '../../../lib/format';
import { paymentLabel, type PaymentRow } from '../../../lib/payments';
import { Chips, Empty, ErrorBox, Loading, Money, PageHeader, Pagination, Stat, StatusPill, type ChipOption } from '../../../components/ui';

interface StatusStat {
  count: number;
  amountCfa: number;
}

interface PaymentsPage {
  items: PaymentRow[];
  total: number;
  page: number;
  totalPages: number;
  summary: Record<'success' | 'pending' | 'failed' | 'cancelled', StatusStat>;
}

type StatusFilter = 'all' | PaymentStatus;

export default function PaiementsPage() {
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PaymentsPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status !== 'all') params.set('status', status);
    let cancelled = false;
    setError(null);
    api<PaymentsPage>(`/backoffice/payments?${params}`)
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [status, page]);

  const s = data?.summary;
  const filters: ChipOption<StatusFilter>[] = [
    { value: 'all', label: 'Tous', count: s ? s.success.count + s.pending.count + s.failed.count + s.cancelled.count : undefined },
    { value: PaymentStatus.SUCCESS, label: 'Encaissés', count: s?.success.count },
    { value: PaymentStatus.PENDING, label: 'En attente', count: s?.pending.count },
    { value: PaymentStatus.FAILED, label: 'Échoués', count: s?.failed.count },
    { value: PaymentStatus.CANCELLED, label: 'Annulés', count: s?.cancelled.count },
  ];

  const what = (p: PaymentRow) => (
    <>
      <span className="text-slate-900">{paymentLabel(p)}</span>
      {p.propertyTitle && <span className="block text-xs text-slate-500 truncate max-w-[16rem]">{p.propertyTitle}</span>}
    </>
  );

  return (
    <>
      <PageHeader title="Paiements" subtitle="Abonnements et mises en avant réglés par les propriétaires et les agences" />

      {s && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
          <div className="col-span-2 lg:col-span-1">
            <Stat icon={Wallet} tone="amber" label="Encaissé" value={<Money amount={s.success.amountCfa} />} hint={`${s.success.count} paiement${s.success.count > 1 ? 's' : ''}`} />
          </div>
          <Stat icon={Clock} tone="slate" label="En attente" value={s.pending.count} hint={s.pending.count ? formatCfa(s.pending.amountCfa) : 'aucun en cours'} />
          <Stat icon={CircleAlert} tone={s.failed.count ? 'red' : 'slate'} label="Échoués" value={s.failed.count} hint={s.failed.count ? formatCfa(s.failed.amountCfa) : 'aucun échec'} />
        </div>
      )}

      <div className="mb-4">
        <Chips
          label="Statut du paiement"
          options={filters}
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
      </div>

      {error ? (
        <ErrorBox message={error} />
      ) : !data ? (
        <Loading />
      ) : data.items.length === 0 ? (
        <Empty icon={Wallet} title="Aucun paiement" />
      ) : (
        <>
          <div className="hidden lg:block card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200/80 bg-sand-50/60">
                <tr>
                  <th className="th">Payeur</th>
                  <th className="th">Achat</th>
                  <th className="th">Moyen</th>
                  <th className="th">Date</th>
                  <th className="th text-right">Montant</th>
                  <th className="th">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-sand-50/50 transition-colors">
                    <td className="td">
                      <p className="text-slate-900">{p.payerName ?? 'Compte supprimé'}</p>
                      <p className="text-xs text-slate-500">{p.payerEmail}</p>
                    </td>
                    <td className="td">{what(p)}</td>
                    <td className="td">
                      <span className="text-slate-900">{PAYMENT_METHOD_LABELS[p.method] ?? p.method}</span>
                      {p.phone && <span className="block text-xs text-slate-500 tabular-nums">{p.phone}</span>}
                    </td>
                    <td className="td text-slate-500 whitespace-nowrap">{formatDateTime(p.createdAt)}</td>
                    <td className="td text-right text-slate-900 tabular-nums whitespace-nowrap">{formatCfa(p.amountCfa)}</td>
                    <td className="td">
                      <StatusPill tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</StatusPill>
                      {p.errorMessage && <span className="block mt-1 text-xs text-slate-500 max-w-[12rem] truncate" title={p.errorMessage}>{p.errorMessage}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="lg:hidden space-y-3">
            {data.items.map((p) => (
              <li key={p.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] text-slate-900 truncate">{p.payerName ?? 'Compte supprimé'}</p>
                    <p className="text-xs text-slate-500 truncate">{paymentLabel(p)}</p>
                  </div>
                  <p className="text-[15px] font-medium text-slate-900 tabular-nums whitespace-nowrap">{formatCfa(p.amountCfa)}</p>
                </div>
                {p.errorMessage && <p className="mt-3 px-3 py-2 rounded-xl bg-coast-50 text-[13px] text-coast-800">{p.errorMessage}</p>}
                <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <p className="min-w-0 text-xs text-slate-500 truncate">
                    {PAYMENT_METHOD_LABELS[p.method] ?? p.method} · {formatDateTime(p.createdAt)}
                  </p>
                  <StatusPill tone={PAYMENT_STATUS[p.status].tone}>{PAYMENT_STATUS[p.status].label}</StatusPill>
                </div>
              </li>
            ))}
          </ul>

          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} unit={['paiement', 'paiements']} onPage={setPage} />
        </>
      )}
    </>
  );
}
