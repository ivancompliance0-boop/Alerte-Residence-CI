'use client';

import React, { useEffect, useState } from 'react';
import { Check, Star, X } from 'lucide-react';
import { RatingStatus } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { formatDate } from '../../../lib/format';
import { useTodo } from '../../../lib/todo';
import { Avatar, Empty, ErrorBox, Loading, PageHeader } from '../../../components/ui';
import { useToast } from '../../../components/Toast';

interface PendingRating {
  id: string;
  propertyTitle: string;
  authorName: string | null;
  score: number;
  comment: string | null;
  createdAt: string;
}

export default function AvisPage() {
  const notify = useToast();
  const { refresh } = useTodo();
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
      notify(status === RatingStatus.APPROVED ? "Avis publié sur l'annonce" : 'Avis rejeté');
      refresh();
    } catch (e: any) {
      notify(e.message || 'Action impossible.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader title="Avis à valider" subtitle="Un avis n'apparaît sur l'annonce qu'après votre validation" />
      {error ? (
        <ErrorBox message={error} />
      ) : !ratings ? (
        <Loading />
      ) : ratings.length === 0 ? (
        <Empty icon={Star} title="Aucun avis en attente">
          Les nouveaux avis des voyageurs arriveront ici.
        </Empty>
      ) : (
        <ul className="grid lg:grid-cols-2 gap-3 lg:gap-4">
          {ratings.map((r) => (
            <li key={r.id} className="card p-4 sm:p-5 flex flex-col">
              <div className="flex items-start gap-3">
                <Avatar name={r.authorName} />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] text-slate-900 truncate">{r.authorName || 'Voyageur'}</p>
                  <p className="text-xs text-slate-500">{formatDate(r.createdAt)}</p>
                </div>
                <div className="flex items-center gap-0.5 pt-1" role="img" aria-label={`${r.score} sur 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`w-4 h-4 ${n <= r.score ? 'fill-ivory-500 text-ivory-500' : 'text-slate-200'}`} strokeWidth={1.75} aria-hidden />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-[13px] text-slate-500 truncate">{r.propertyTitle}</p>
              {r.comment ? (
                <p className="mt-2 text-[15px] leading-relaxed text-slate-800">« {r.comment} »</p>
              ) : (
                <p className="mt-2 text-sm text-slate-400">Note sans commentaire</p>
              )}
              <div className="mt-auto pt-4 grid grid-cols-2 gap-2.5">
                <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, RatingStatus.REJECTED)} className="btn-danger">
                  <X className="w-4 h-4" aria-hidden /> Rejeter
                </button>
                <button type="button" disabled={busyId === r.id} onClick={() => moderate(r.id, RatingStatus.APPROVED)} className="btn-primary">
                  <Check className="w-4 h-4" aria-hidden /> Publier
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
