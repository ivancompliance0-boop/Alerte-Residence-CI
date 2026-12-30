'use client';

import React, { useEffect, useState } from 'react';
import { CalendarCheck, Moon, Users } from 'lucide-react';
import { BookingStatus } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { BOOKING_STATUS, formatCfa, formatDate, formatStay } from '../../../lib/format';
import { Chips, Empty, ErrorBox, Loading, PageHeader, Pagination, StatusPill, type ChipOption } from '../../../components/ui';

interface BookingRow {
  id: string;
  status: BookingStatus;
  property: { id: string; title: string; commune: string } | null;
  guest: { fullName: string; email: string; phone: string | null } | null;
  hostName: string | null;
  checkInDate: string;
  checkOutDate: string;
  nightsCount: number;
  guestsCount: number;
  totalAmountCfa: number;
  createdAt: string;
}

interface BookingsPage {
  items: BookingRow[];
  total: number;
  page: number;
  totalPages: number;
  summary: Record<BookingStatus, number>;
}

type StatusFilter = 'all' | BookingStatus;

const ORDER: BookingStatus[] = [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED, BookingStatus.REJECTED, BookingStatus.CANCELLED];
const PLURAL: Record<BookingStatus, string> = {
  [BookingStatus.PENDING]: 'En attente',
  [BookingStatus.CONFIRMED]: 'Confirmées',
  [BookingStatus.COMPLETED]: 'Terminées',
  [BookingStatus.REJECTED]: 'Refusées',
  [BookingStatus.CANCELLED]: 'Annulées',
};

export default function ReservationsPage() {
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BookingsPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status !== 'all') params.set('status', status);
    let cancelled = false;
    setError(null);
    api<BookingsPage>(`/backoffice/bookings?${params}`)
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [status, page]);

  const filters: ChipOption<StatusFilter>[] = [
    { value: 'all', label: 'Toutes', count: data ? Object.values(data.summary).reduce((a, b) => a + b, 0) : undefined },
    ...ORDER.map((s) => ({ value: s as StatusFilter, label: PLURAL[s], count: data?.summary[s] })),
  ];

  return (
    <>
      <PageHeader title="Réservations" subtitle="Demandes envoyées par les voyageurs ; le séjour se règle directement avec l'hôte" />

      <div className="mb-4">
        <Chips
          label="Statut de la demande"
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
        <Empty icon={CalendarCheck} title="Aucune demande de réservation" />
      ) : (
        <>
          <div className="hidden lg:block card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200/80 bg-sand-50/60">
                <tr>
                  <th className="th">Résidence</th>
                  <th className="th">Voyageur</th>
                  <th className="th">Séjour</th>
                  <th className="th">Montant indicatif</th>
                  <th className="th">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((b) => (
                  <tr key={b.id} className="hover:bg-sand-50/50 transition-colors">
                    <td className="td">
                      <p className="text-slate-900 truncate max-w-[18rem]">{b.property?.title ?? 'Annonce supprimée'}</p>
                      <p className="text-xs text-slate-500">{[b.property?.commune, b.hostName].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className="td">
                      <p className="text-slate-900">{b.guest?.fullName ?? '—'}</p>
                      <p className="text-xs text-slate-500">{b.guest?.phone ?? b.guest?.email}</p>
                    </td>
                    <td className="td whitespace-nowrap">
                      <p className="text-slate-900">{formatStay(b.checkInDate, b.checkOutDate)}</p>
                      <p className="text-xs text-slate-500">
                        {b.nightsCount} nuit{b.nightsCount > 1 ? 's' : ''} · {b.guestsCount} pers.
                      </p>
                    </td>
                    <td className="td tabular-nums whitespace-nowrap">{formatCfa(b.totalAmountCfa)}</td>
                    <td className="td">
                      <StatusPill tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</StatusPill>
                      <span className="block mt-1 text-xs text-slate-500">demande du {formatDate(b.createdAt)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="lg:hidden space-y-3">
            {data.items.map((b) => (
              <li key={b.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] leading-snug text-slate-900 line-clamp-2">{b.property?.title ?? 'Annonce supprimée'}</p>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">{[b.property?.commune, b.hostName].filter(Boolean).join(' · ')}</p>
                  </div>
                  <StatusPill tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</StatusPill>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-600">
                  <span className="text-slate-900">{formatStay(b.checkInDate, b.checkOutDate)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Moon className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden /> {b.nightsCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden /> {b.guestsCount}
                  </span>
                </div>
                <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <p className="min-w-0 text-[13px] text-slate-600 truncate">{b.guest?.fullName ?? '—'}</p>
                  <p className="text-sm text-slate-900 tabular-nums whitespace-nowrap">{formatCfa(b.totalAmountCfa)}</p>
                </div>
              </li>
            ))}
          </ul>

          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} unit={['demande', 'demandes']} onPage={setPage} />
        </>
      )}
    </>
  );
}
