'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../lib/auth';

const POINTS = ['Comptes et agences', 'Annonces et avis', 'Paiements des abonnements'];

export default function ConnexionPage() {
  const { operator, isLoading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && operator) router.replace('/');
  }, [isLoading, operator, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      router.replace('/');
    } catch (err: any) {
      setError(err.message || 'Identifiants incorrects.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-6 sm:px-10 py-8 lg:py-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="Alerte Résidence CI" className="h-8 lg:h-9 w-auto self-start" />

        <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto my-auto py-10 space-y-6 animate-enter">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden /> Accès réservé à l&apos;équipe
            </p>
            <h1 className="text-[1.9rem] leading-tight sm:text-4xl text-slate-900">Administration</h1>
            <p className="text-[15px] text-slate-600">Connectez-vous avec votre compte d&apos;équipe.</p>
          </div>

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-coast-50 text-coast-800 border border-coast-200 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-[18px] h-[18px] text-coast-500 shrink-0 mt-px" strokeWidth={1.75} aria-hidden />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="label-text" htmlFor="email">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} aria-hidden />
                <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pl-11"
                />
              </div>
            </div>
            <div>
              <label className="label-text" htmlFor="password">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} aria-hidden />
                <input
                  id="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pl-11 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  aria-pressed={visible}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  {visible ? <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden /> : <Eye className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : 'Se connecter'}
          </button>
        </form>

        <p className="text-xs text-slate-400 text-center lg:text-left">Espace privé · les actions sont enregistrées</p>
      </div>

      <aside className="hidden lg:flex relative m-4 rounded-[2rem] overflow-hidden bg-brand-900 text-white" aria-hidden>
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full border border-white/10" />
        <div className="absolute -top-8 -right-8 w-64 h-64 rounded-full border border-white/10" />
        <div className="absolute -bottom-40 -left-24 w-[30rem] h-[30rem] rounded-full bg-brand-800/60" />
        <div className="relative mt-auto p-12 space-y-7">
          <p className="font-display text-[2.6rem] leading-[1.1] text-balance">Veiller sur la plateforme, chaque jour.</p>
          <ul className="flex flex-wrap gap-2">
            {POINTS.map((point) => (
              <li key={point} className="px-3.5 py-1.5 rounded-full bg-white/10 text-[13px] text-brand-50">
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
