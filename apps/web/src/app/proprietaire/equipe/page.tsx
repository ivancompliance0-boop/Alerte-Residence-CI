'use client';

import React, { useEffect, useState } from 'react';
import { Users, Loader2, UserPlus, KeyRound, Copy, Check } from 'lucide-react';
import { RequireAuth } from '../../../components/RequireAuth';
import { apiRequest } from '../../../lib/auth/api';
import { UserRole } from '@alerte-residence/shared';

function EquipeContent() {
  const [members, setMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notEligible, setNotEligible] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdMember, setCreatedMember] = useState<{ email: string; temporaryPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = () => {
    setIsLoading(true);
    apiRequest('/organizations/members')
      .then((data) => {
        setMembers(data || []);
        setNotEligible(null);
      })
      .catch((err) => setNotEligible(err.message || 'Fonctionnalité indisponible.'))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest('/organizations/members', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, phone: phone || undefined }),
      });
      setCreatedMember({ email: res.email, temporaryPassword: res.temporaryPassword });
      setFullName('');
      setEmail('');
      setPhone('');
      load();
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'ajout du membre.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyPassword = () => {
    if (!createdMember) return;
    navigator.clipboard?.writeText(createdMember.temporaryPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
          <Users className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Équipe de l&apos;agence</h1>
          <p className="text-xs text-slate-500">Réservé au Manager — formule Pro Argent et supérieure</p>
        </div>
      </div>

      {notEligible ? (
        <div className="glass-card p-10 text-center text-sm text-slate-600">{notEligible}</div>
      ) : (
        <>
          {createdMember && (
            <div className="glass-card p-5 border-brand-300 bg-brand-50/60 space-y-2">
              <p className="text-xs font-bold text-brand-800 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" /> Compte créé pour {createdMember.email}
              </p>
              <p className="text-xs text-slate-600">Mot de passe temporaire (à communiquer une seule fois, non récupérable ensuite) :</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-mono">
                  {createdMember.temporaryPassword}
                </code>
                <button type="button" onClick={copyPassword} className="btn-secondary px-3 py-2">
                  {copied ? <Check className="w-4 h-4 text-brand-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="glass-panel p-6 space-y-4 max-w-lg">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-brand-600" /> Ajouter un membre
            </h2>
            {errorMsg && <p className="text-xs text-coast-700 bg-coast-50 border border-coast-200 rounded-lg p-2.5">{errorMsg}</p>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="label-text">Nom complet</label>
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="input-field" />
              </div>
              <div>
                <label className="label-text">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-field" />
              </div>
              <div>
                <label className="label-text">Téléphone (optionnel)</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" placeholder="Ex: 0701020304" />
              </div>
              <button type="submit" disabled={isSubmitting} className="btn-accent w-full py-2.5">
                {isSubmitting ? 'Création...' : 'Créer le compte membre'}
              </button>
            </form>
          </div>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Membres ({members.length})</h2>
            {isLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-brand-600" /></div>
            ) : (
              <div className="glass-card divide-y divide-slate-100">
                {members.map((m) => (
                  <div key={m.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{m.fullName}</p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                      {m.agencyRole === 'manager' ? 'Manager' : 'Membre'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default function EquipePage() {
  return (
    <RequireAuth allowedRoles={[UserRole.AGENCY_STAFF, UserRole.ADMIN]}>
      <EquipeContent />
    </RequireAuth>
  );
}
