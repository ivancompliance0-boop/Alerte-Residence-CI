'use client';

import React, { useEffect, useState } from 'react';
import { Star, Check, X } from 'lucide-react';
import { RatingStatus } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { formatDate } from '../../../lib/format';
import { PageHeader, Loading, Empty, ErrorBox } from '../../../components/ui';

interface PendingRating {
  id: string;
  propertyTitle: string;
  authorName: string | null;
  score: number;
  comment: string | null;
  createdAt: string;
}

export default function AvisPage() {
  const [ratings, setRatings] = useState<PendingRating[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api<PendingRating[]>('/ratings/pending')
      .then(setRatings)
      .catch((e) => setError(e.message));
  }, []);

  const moderate = async (id: string, status: RatingStatus) => {
    setBusyId(id);
    try {
      await api(`/ratings/${id}/moderate`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setRatings((prev) => prev && prev.filter((r) => r.id !== id));
    } catch (e: any) {
      alert(e.message || 'Action impossible.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader title="Modération des avis" subtitle="Approuvez ou rejetez les notes des voyageurs avant leur publication" />
      {error ? (
        <ErrorBox message={error} />
      ) : !ratings ? (
        <Loading />
      ) : ratings.length === 0 ? (
        <Empty>Aucun avis en attente de modération.</Empty>
      ) : (
        <div className="space-y-3">
          {ratings.map((r) => (
            <div key={r.id} className="card p-4 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">{r.propertyTitle}</p>
                  <p className="text-[11px] text-slate-500">
                    Par {r.authorName || 'Voyageur'} · {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-0.5" aria-label={`${r.score} sur 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`w-4 h-4 ${n <= r.score ? 'fill-ivory-500 text-ivory-500' : 'text-slate-300'}`} />
                  ))}
                </div>
              </div>
              {r.comment && <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg">{r.comment}</p>}
              <div className="flex gap-2 justify-end">
                <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, RatingStatus.REJECTED)} className="btn-danger">
                  <X className="w-3.5 h-3.5" /> Rejeter
                </button>
                <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, RatingStatus.APPROVED)} className="btn-primary !px-3 !py-1.5 !text-xs">
                  <Check className="w-3.5 h-3.5" /> Approuver
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
