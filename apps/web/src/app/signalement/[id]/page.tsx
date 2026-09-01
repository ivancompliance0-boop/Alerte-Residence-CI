'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Building,
  User,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Camera,
  ExternalLink,
} from 'lucide-react';
import { apiRequest } from '../../../lib/auth/api';
import { ReportStatusBadge } from '../../../components/ReportStatusBadge';
import { MapPicker } from '../../../components/MapPicker';
import { formatDateFr } from '../../../lib/utils';

export default function SignalementDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [report, setReport] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    apiRequest(`/reports/${id}`)
      .then((data) => {
        setReport(data);
      })
      .catch((err) => {
        setError(err.message || 'Signalement introuvable.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-10 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 rounded-3xl bg-slate-100 dark:bg-slate-900" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="max-w-xl mx-auto glass-panel p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center mx-auto text-rose-500">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Signalement introuvable</h1>
        <p className="text-xs text-slate-500">{error || 'Le signalement demandé n\'existe pas ou a été supprimé.'}</p>
        <button onClick={() => router.push('/mes-signalements')} className="btn-secondary">
          Retour à mes signalements
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/mes-signalements"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour à la liste
        </Link>
      </div>

      {/* Main Details Card */}
      <div className="glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wide">
                {report.commune}
              </span>
              {report.residenceName && (
                <span className="text-xs text-slate-500">• {report.residenceName}</span>
              )}
              <span className="text-[11px] text-slate-400 font-mono">
                #{report.id.slice(0, 8)}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {report.title}
            </h1>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <ReportStatusBadge status={report.status} />
          </div>
        </div>

        {/* Description & Attributes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <div className="space-y-2">
              <h2 className="label-text">Description de l&apos;incident</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {report.description}
              </p>
            </div>

            {/* Resolution notes if present */}
            {report.resolutionNotes && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-1.5 text-xs">
                <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Note de résolution / Intervention effectuée :
                </span>
                <p className="text-emerald-950 dark:text-emerald-200 leading-relaxed">
                  {report.resolutionNotes}
                </p>
              </div>
            )}

            {/* Photos gallery */}
            {report.attachments && report.attachments.length > 0 && (
              <div className="space-y-2">
                <h2 className="label-text">Photos jointes ({report.attachments.length})</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {report.attachments.map((att: any, idx: number) => (
                    <a
                      key={att.id || idx}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 group bg-slate-950 block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={att.url}
                        alt={att.filename}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-semibold transition-opacity">
                        Agrandir ↗
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Localisation Map Preview */}
            <div className="space-y-2">
              <h2 className="label-text">Localisation géographique</h2>
              <MapPicker
                latitude={report.location.latitude}
                longitude={report.location.longitude}
                onChange={() => {}}
                interactive={false}
                className="h-60 rounded-2xl"
              />
              {report.addressDetails && (
                <p className="text-xs text-slate-500">
                  <strong>Précisions :</strong> {report.addressDetails}
                </p>
              )}
            </div>
          </div>

          {/* Sidebar Metadata & Status Timeline */}
          <div className="space-y-6">
            <div className="glass-card p-5 space-y-4 text-xs">
              <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                Informations Clés
              </h3>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Calendar className="w-4 h-4 text-brand-600" />
                  <span>Dépôt : {formatDateFr(report.submittedAt)}</span>
                </div>

                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <MapPin className="w-4 h-4 text-brand-600" />
                  <span>Commune : <strong>{report.commune}</strong></span>
                </div>

                {report.assignedOrganization && (
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                    <Building className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <span>
                      Attribué à : <strong>{report.assignedOrganization.name}</strong>
                    </span>
                  </div>
                )}

                {report.slaDeadline && (
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span>Délai SLA max : {formatDateFr(report.slaDeadline)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Timeline */}
            <div className="glass-card p-5 space-y-4">
              <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                Historique de Traitement
              </h3>

              <div className="relative pl-4 space-y-4 border-l-2 border-slate-200 dark:border-slate-800">
                {report.statusHistory && report.statusHistory.length > 0 ? (
                  report.statusHistory.map((hist: any, i: number) => (
                    <div key={hist.id || i} className="relative space-y-1">
                      <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-brand-500 ring-4 ring-white dark:ring-slate-900" />
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>{formatDateFr(hist.createdAt)}</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          {hist.actorName || 'Modération'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                        {hist.comment || `Passage au statut ${hist.toStatus}`}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">Aucun historique enregistré.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
