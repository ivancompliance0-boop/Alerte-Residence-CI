'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, EyeOff, Home, ImageOff, MapPin, RotateCcw } from 'lucide-react';
import { PropertyStatus, PropertyType } from '@alerte-residence/shared';
import { api } from '../../../lib/api';
import { PROPERTY_TYPE_LABELS, SITE_URL, formatCfa, formatDate, mediaUrl, type Tone } from '../../../lib/format';
import { Chips, ConfirmSheet, Empty, ErrorBox, Loading, PageHeader, Pagination, SearchBox, StatusPill, type ChipOption } from '../../../components/ui';
import { useToast } from '../../../components/Toast';

interface Listing {
  id: string;
  title: string;
  type: PropertyType;
  commune: string;
  status: PropertyStatus;
  moderatedAt: string | null;
  moderationReason: string | null;
  pricePerNightCfa: number;
  coverUrl: string | null;
  photosCount: number;
  owner: { id: string; fullName: string; email: string; phone: string | null } | null;
  organization: { id: string; name: string } | null;
  createdAt: string;
}

interface ListingsPage {
  items: Listing[];
  total: number;
  page: number;
  totalPages: number;
}

type StatusFilter = 'all' | 'published' | 'draft' | 'suspended' | 'moderated';

const FILTERS: ChipOption<StatusFilter>[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'published', label: 'En ligne' },
  { value: 'draft', label: 'Brouillons' },
  { value: 'suspended', label: "Dépubliées par l'hôte" },
  { value: 'moderated', label: "Retirées par l'équipe" },
];

/** Motifs proposés en un toucher ; le texte reste modifiable. */
const REASONS = ['Photos trompeuses ou de mauvaise qualité', 'Informations inexactes', 'Annonce en double', 'Signalement de voyageurs'];

/** L'annonce correspond-elle encore au filtre affiché ? (après un retrait ou un rétablissement) */
function matches(l: Listing, filter: StatusFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'moderated') return !!l.moderatedAt;
  return !l.moderatedAt && l.status === filter;
}

function statusOf(l: Listing): { label: string; tone: Tone } {
  if (l.moderatedAt) return { label: "Retirée par l'équipe", tone: 'red' };
  if (l.status === PropertyStatus.PUBLISHED) return { label: 'En ligne', tone: 'green' };
  if (l.status === PropertyStatus.DRAFT) return { label: 'Brouillon', tone: 'slate' };
  return { label: "Dépubliée par l'hôte", tone: 'amber' };
}

function Cover({ listing, className }: { listing: Listing; className: string }) {
  const src = mediaUrl(listing.coverUrl);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={`object-cover bg-sand-100 ${className}`} />
  ) : (
    <span className={`flex items-center justify-center bg-sand-100 text-slate-400 ${className}`}>
      <ImageOff className="w-5 h-5" strokeWidth={1.75} aria-hidden />
    </span>
  );
}

export default function AnnoncesPage() {
  const notify = useToast();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListingsPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<Listing | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status !== 'all') params.set('status', status);
    if (query) params.set('q', query);
    let cancelled = false;
    setError(null);
    api<ListingsPage>(`/backoffice/properties?${params}`)
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [status, query, page]);

  const search = useCallback((q: string) => {
    setQuery(q);
    setPage(1);
  }, []);

  const open = (listing: Listing) => {
    setReason('');
    setTarget(listing);
  };

  const withdrawing = !!target && !target.moderatedAt;

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const updated = await api<Listing>(`/backoffice/properties/${target.id}/moderation`, {
        method: 'PATCH',
        body: JSON.stringify(withdrawing ? { moderated: true, reason: reason.trim() } : { moderated: false }),
      });
      setData((prev) => {
        if (!prev) return prev;
        // Une annonce qui ne correspond plus au filtre affiché quitte la liste.
        const stays = matches(updated, status);
        const items = stays ? prev.items.map((l) => (l.id === updated.id ? updated : l)) : prev.items.filter((l) => l.id !== updated.id);
        return { ...prev, items, total: stays ? prev.total : prev.total - 1 };
      });
      notify(withdrawing ? "Annonce retirée du site, l'hôte est prévenu" : 'Annonce rétablie');
      setTarget(null);
    } catch (e: any) {
      notify(e.message || 'Action impossible.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const host = (l: Listing) => l.organization?.name ?? l.owner?.fullName ?? '—';

  const actions = (l: Listing, grow = false) => (
    <div className={`flex items-center gap-2 ${grow ? '' : 'justify-end'}`}>
      {SITE_URL && l.status === PropertyStatus.PUBLISHED && (
        <a
          href={`${SITE_URL}/logement/${l.id}`}
          target="_blank"
          rel="noreferrer"
          title="Voir sur le site"
          aria-label={`Voir « ${l.title} » sur le site`}
          className="btn-secondary btn-sm !px-2.5"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden />
        </a>
      )}
      {l.moderatedAt ? (
        <button type="button" onClick={() => open(l)} className={`btn-secondary btn-sm ${grow ? 'flex-1' : ''}`}>
          <RotateCcw className="w-3.5 h-3.5" aria-hidden /> Rétablir
        </button>
      ) : (
        <button type="button" onClick={() => open(l)} className={`btn-danger btn-sm ${grow ? 'flex-1' : ''}`}>
          <EyeOff className="w-3.5 h-3.5" aria-hidden /> Retirer du site
        </button>
      )}
    </div>
  );

  return (
    <>
      <PageHeader title="Annonces" subtitle="Toutes les résidences déposées sur la plateforme" />

      <div className="flex flex-col gap-3 mb-4">
        <SearchBox onSearch={search} placeholder="Titre, commune ou hôte" className="lg:max-w-md" />
        <Chips
          label="Statut de l'annonce"
          options={FILTERS}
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
        <Empty icon={Home} title="Aucune annonce trouvée">
          {query ? 'Essayez un autre titre ou une autre commune.' : undefined}
        </Empty>
      ) : (
        <>
          <div className="hidden lg:block card overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-200/80 bg-sand-50/60">
                <tr>
                  <th className="th">Annonce</th>
                  <th className="th">Hôte</th>
                  <th className="th">Prix par nuit</th>
                  <th className="th">Statut</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((l) => {
                  const s = statusOf(l);
                  return (
                    <tr key={l.id} className="hover:bg-sand-50/50 transition-colors">
                      <td className="td">
                        <div className="flex items-center gap-3.5">
                          <Cover listing={l} className="w-[4.5rem] h-14 rounded-xl shrink-0" />
                          <div className="min-w-0">
                            <p className="text-slate-900 truncate max-w-[19rem]">{l.title}</p>
                            <p className="text-xs text-slate-500">
                              {PROPERTY_TYPE_LABELS[l.type]} · {l.commune} · {l.photosCount} photo{l.photosCount > 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="td">
                        <span className="text-slate-900">{host(l)}</span>
                        <span className="block text-xs text-slate-500">déposée le {formatDate(l.createdAt)}</span>
                      </td>
                      <td className="td tabular-nums whitespace-nowrap">{formatCfa(l.pricePerNightCfa)}</td>
                      <td className="td">
                        <StatusPill tone={s.tone}>{s.label}</StatusPill>
                        {l.moderationReason && <span className="block mt-1 text-xs text-slate-500 max-w-[14rem] truncate" title={l.moderationReason}>{l.moderationReason}</span>}
                      </td>
                      <td className="td">{actions(l)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="lg:hidden space-y-3">
            {data.items.map((l) => {
              const s = statusOf(l);
              return (
                <li key={l.id} className="card overflow-hidden">
                  <div className="flex gap-3.5 p-3.5">
                    <Cover listing={l} className="w-24 h-24 rounded-xl shrink-0" />
                    <div className="min-w-0 flex-1 py-0.5">
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden /> {l.commune}
                      </p>
                      <p className="mt-0.5 text-[15px] leading-snug text-slate-900 line-clamp-2">{l.title}</p>
                      <p className="mt-1 text-[13px] text-slate-600 truncate">{host(l)}</p>
                    </div>
                  </div>
                  {l.moderationReason && <p className="mx-3.5 mb-3 px-3 py-2 rounded-xl bg-coast-50 text-[13px] text-coast-800">{l.moderationReason}</p>}
                  <div className="px-3.5 pb-3.5 flex items-center justify-between gap-3">
                    <StatusPill tone={s.tone}>{s.label}</StatusPill>
                    <p className="text-sm text-slate-900 tabular-nums">{formatCfa(l.pricePerNightCfa)}</p>
                  </div>
                  <div className="px-3.5 py-3 border-t border-slate-100 bg-sand-50/50">{actions(l, true)}</div>
                </li>
              );
            })}
          </ul>

          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} unit={['annonce', 'annonces']} onPage={setPage} />
        </>
      )}

      <ConfirmSheet
        open={!!target}
        onClose={() => setTarget(null)}
        title={withdrawing ? 'Retirer cette annonce ?' : 'Rétablir cette annonce ?'}
        confirmLabel={withdrawing ? 'Retirer du site' : 'Rétablir'}
        danger={withdrawing}
        busy={busy}
        disabled={withdrawing && reason.trim().length < 5}
        onConfirm={confirm}
      >
        {target && (
          <>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-sand-50 border border-sand-200/70">
              <Cover listing={target} className="w-16 h-14 rounded-xl shrink-0" />
              <div className="min-w-0">
                <p className="text-sm text-slate-900 line-clamp-2">{target.title}</p>
                <p className="text-xs text-slate-500 truncate">
                  {target.commune} · {host(target)}
                </p>
              </div>
            </div>
            {withdrawing ? (
              <>
                <p>L&apos;annonce disparaît du site et l&apos;hôte ne peut pas la republier lui-même. Il reçoit le motif.</p>
                <div>
                  <label htmlFor="motif" className="label-text">
                    Motif transmis à l&apos;hôte
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2.5">
                    {REASONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setReason(r)}
                        className={`px-3 py-1.5 rounded-full text-[13px] border transition-colors ${
                          reason === r ? 'bg-brand-50 border-brand-200 text-brand-800' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="motif"
                    rows={3}
                    maxLength={300}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Expliquez en une phrase ce qui doit être corrigé"
                    className="input-field resize-none"
                  />
                </div>
              </>
            ) : (
              <p>L&apos;annonce redevient visible sur le site et l&apos;hôte en est informé.</p>
            )}
          </>
        )}
      </ConfirmSheet>
    </>
  );
}
