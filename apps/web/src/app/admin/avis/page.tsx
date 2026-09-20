'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Loader2, Star, Check, X } from 'lucide-react';
import { RequireAuth } from '../../../components/RequireAuth';
import { apiRequest } from '../../../lib/auth/api';
import { formatDateOnlyFr } from '../../../lib/utils';
import { UserRole, RatingStatus } from '@alerte-residence/shared';

function ModerationAvisContent() {
  const [ratings, setRatings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setIsLoading(true);
    apiRequest('/ratings/pending')
      .then(setRatings)
      .catch(() => setRatings([]))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (id: string, status: RatingStatus) => {
    setBusyId(id);
    try {
      await apiRequest(`/ratings/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setRatings((prev) => prev.filter((r) => r.id !== id));
    } catch (err: any) {
      alert(err.message || 'Action impossible.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">Modération des avis</h1>
          <p className="text-xs text-slate-500">Approuvez ou rejetez les notes déposées par les voyageurs avant leur publication</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      ) : ratings.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-slate-500">
          Aucun avis en attente de modération.
        </div>
      ) : (
        <div className="space-y-3">
          {ratings.map((r) => (
            <div key={r.id} className="glass-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{r.propertyTitle}</p>
                  <p className="text-[11px] text-slate-500">
                    Par {r.authorName || 'Voyageur'} · {formatDateOnlyFr(r.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`w-4 h-4 ${n <= r.score ? 'fill-ivory-500 text-ivory-500' : 'text-slate-300 dark:text-slate-700'}`} />
                  ))}
                </div>
              </div>

              {r.comment && (
                <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-lg">
                  {r.comment}
                </p>
              )}

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => moderate(r.id, RatingStatus.REJECTED)}
                  className="btn-secondary text-xs py-1.5 px-3 text-coast-600"
                >
                  <X className="w-3.5 h-3.5" /> Rejeter
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => moderate(r.id, RatingStatus.APPROVED)}
                  className="btn-accent text-xs py-1.5 px-3"
                >
                  <Check className="w-3.5 h-3.5" /> Approuver
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ModerationAvisPage() {
  return (
    <RequireAuth allowedRoles={[UserRole.ADMIN]}>
      <ModerationAvisContent />
    </RequireAuth>
  );
}
