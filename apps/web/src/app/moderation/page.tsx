'use client';

import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Building,
  UserCheck,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { RequireAuth } from '../../components/RequireAuth';
import { ReportStatusBadge } from '../../components/ReportStatusBadge';
import { apiRequest } from '../../lib/auth/api';
import { formatDateFr } from '../../lib/utils';
import {
  UserRole,
  ReportStatus,
  ReportSeverity,
  ALLOWED_STATUS_TRANSITIONS,
  REPORT_STATUS_LABELS,
} from '@alerte-residence/shared';

export default function ModerationPage() {
  const [reports, setReports] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal de transition
  const [modalOpen, setModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<ReportStatus>(ReportStatus.VALIDATED);
  const [assignedOrgId, setAssignedOrgId] = useState('');
  const [commentText, setCommentText] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [slaRunning, setSlaRunning] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [repData, orgData] = await Promise.all([
        apiRequest('/reports?limit=100'),
        apiRequest('/organizations'),
      ]);
      setReports(repData.items || []);
      setOrganizations(orgData || []);
    } catch (e) {
      console.error('Failed to load moderation data:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openTransitionModal = (report: any) => {
    setSelectedReport(report);
    const possibleNext = ALLOWED_STATUS_TRANSITIONS[report.status as ReportStatus] || [];
    setTargetStatus(possibleNext[0] || ReportStatus.VALIDATED);
    setAssignedOrgId(report.assignedOrganizationId || '');
    setCommentText('');
    setRejectionReason('');
    setResolutionNotes('');
    setModalOpen(true);
  };

  const handleStatusSubmit = async () => {
    if (!selectedReport) return;
    setIsUpdating(true);
    setFeedbackMsg(null);

    try {
      await apiRequest(`/moderation/reports/${selectedReport.id}/status`, {
        method: 'POST',
        body: JSON.stringify({
          status: targetStatus,
          comment: commentText,
          rejectionReason: targetStatus === ReportStatus.REJECTED ? rejectionReason : undefined,
          resolutionNotes: targetStatus === ReportStatus.RESOLVED ? resolutionNotes : undefined,
          assignedOrganizationId: assignedOrgId || undefined,
        }),
      });

      setModalOpen(false);
      setFeedbackMsg(`Signalement #${selectedReport.id.slice(0, 8)} mis à jour avec succès !`);
      await loadData();
    } catch (err: any) {
      setFeedbackMsg(`Erreur : ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleTriggerSla = async () => {
    setSlaRunning(true);
    try {
      const res = await apiRequest('/moderation/sla/run', { method: 'POST' });
      setFeedbackMsg(`Passe SLA exécutée : ${res.escalatedCount} signalement(s) escaladé(s).`);
      await loadData();
    } catch (err: any) {
      setFeedbackMsg(`Erreur SLA : ${err.message}`);
    } finally {
      setSlaRunning(false);
    }
  };

  const filteredReports = reports.filter((r) => {
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.commune.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <RequireAuth allowedRoles={[UserRole.MODERATOR, UserRole.ADMIN, UserRole.ORG_MEMBER]}>
      <div className="space-y-6">
        {/* Header */}
        <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
              Console de Modération &amp; Tri
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Gestion &amp; Qualification des Alertes
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTriggerSla}
              disabled={slaRunning}
              className="btn-secondary text-xs"
              title="Vérifier les délais de traitement et escalader les urgences"
            >
              <Clock className={`w-3.5 h-3.5 ${slaRunning ? 'animate-spin' : ''}`} />
              Contrôle SLA
            </button>
            <button onClick={loadData} className="btn-secondary text-xs">
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
        </div>

        {feedbackMsg && (
          <div className="p-4 rounded-2xl bg-brand-50 text-brand-900 dark:bg-brand-950/60 dark:text-brand-200 border border-brand-200 dark:border-brand-800 text-xs flex items-center gap-2 animate-fade-in">
            <ShieldCheck className="w-4 h-4 text-brand-600" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="glass-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Recherche par titre, commune..."
              className="input-field pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            {[
              { id: 'all', label: 'Tous' },
              { id: ReportStatus.SUBMITTED, label: 'Nouveaux (Déposés)' },
              { id: ReportStatus.TRIAGING, label: 'En tri' },
              { id: ReportStatus.VALIDATED, label: 'Validés' },
              { id: ReportStatus.ASSIGNED, label: 'Affectés' },
              { id: ReportStatus.IN_PROGRESS, label: 'En cours' },
              { id: ReportStatus.RESOLVED, label: 'Résolus' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  statusFilter === f.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reports Table */}
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-4">Réf &amp; Titre</th>
                  <th className="p-4">Commune / Résidence</th>
                  <th className="p-4">Gravité</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4">Organisation</th>
                  <th className="p-4">Dépôt</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 animate-pulse">
                      Chargement des signalements...
                    </td>
                  </tr>
                ) : filteredReports.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      Aucun signalement en attente pour ce critère.
                    </td>
                  </tr>
                ) : (
                  filteredReports.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                      <td className="p-4">
                        <div className="space-y-0.5 max-w-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-slate-400">
                              #{r.id.slice(0, 8)}
                            </span>
                            {r.suspectedDuplicate && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                                Doublon suspecté
                              </span>
                            )}
                            {r.slaEscalated && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pulse">
                                SLA Dépassé (Niv {r.slaEscalationLevel})
                              </span>
                            )}
                          </div>
                          <p className="font-bold text-slate-900 dark:text-white truncate">{r.title}</p>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{r.commune}</span>
                        {r.residenceName && <p className="text-[11px] text-slate-500">{r.residenceName}</p>}
                      </td>

                      <td className="p-4">
                        <span
                          className={`font-bold capitalize ${
                            r.severity === 'critical'
                              ? 'text-rose-600 font-extrabold'
                              : r.severity === 'high'
                              ? 'text-orange-600'
                              : r.severity === 'medium'
                              ? 'text-amber-600'
                              : 'text-blue-600'
                          }`}
                        >
                          {r.severity}
                        </span>
                      </td>

                      <td className="p-4">
                        <ReportStatusBadge status={r.status} />
                      </td>

                      <td className="p-4 text-slate-600 dark:text-slate-300">
                        {r.assignedOrganization?.name || (
                          <span className="text-slate-400 italic">Non assigné</span>
                        )}
                      </td>

                      <td className="p-4 text-slate-500">{formatDateFr(r.submittedAt)}</td>

                      <td className="p-4 text-right">
                        <button
                          onClick={() => openTransitionModal(r)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-500 text-white shadow-sm transition-all"
                        >
                          Traiter / Qualifier
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal de transition de statut */}
        {modalOpen && selectedReport && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="glass-panel max-w-lg w-full p-6 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase">
                    Mise à jour du statut
                  </span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {selectedReport.title}
                  </h3>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Statut Cible */}
                <div>
                  <label className="label-text">Nouveau statut cible *</label>
                  <select
                    value={targetStatus}
                    onChange={(e) => setTargetStatus(e.target.value as ReportStatus)}
                    className="input-field"
                  >
                    {ALLOWED_STATUS_TRANSITIONS[selectedReport.status as ReportStatus]?.map((st) => (
                      <option key={st} value={st}>
                        {REPORT_STATUS_LABELS[st]} ({st})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Affectation Organisation */}
                <div>
                  <label className="label-text">Affecter à une organisation / Syndic</label>
                  <select
                    value={assignedOrgId}
                    onChange={(e) => setAssignedOrgId(e.target.value)}
                    className="input-field"
                  >
                    <option value="">-- Aucune affectation --</option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name} ({org.sector} - {org.commune || 'Abidjan'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Motif si Rejet */}
                {targetStatus === ReportStatus.REJECTED && (
                  <div>
                    <label className="label-text text-rose-600">Motif de rejet *</label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Ex: Hors périmètre, doublon avec incident existant..."
                      className="input-field"
                    />
                  </div>
                )}

                {/* Notes de résolution si Résolu */}
                {targetStatus === ReportStatus.RESOLVED && (
                  <div>
                    <label className="label-text text-emerald-600">
                      Rapport / Notes de résolution *
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Détaillez les travaux effectués, date d'intervention et réparations validées..."
                      className="input-field"
                    />
                  </div>
                )}

                {/* Commentaire pour l'historique */}
                <div>
                  <label className="label-text">Commentaire public / Note d&apos;historique</label>
                  <textarea
                    rows={2}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Commentaire consigné dans l'historique du signalement..."
                    className="input-field"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleStatusSubmit}
                  disabled={isUpdating}
                  className="btn-primary"
                >
                  {isUpdating ? 'Enregistrement...' : 'Enregistrer la décision'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RequireAuth>
  );
}
