'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, Lock, Mail, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../lib/auth/context';

function ConnexionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams?.get('redirect') || '/';
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Veuillez renseigner votre email et mot de passe.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      await login({ email, password });
      router.push(redirectUrl);
    } catch (err: any) {
      setErrorMsg(err.message || 'Identifiants incorrects.');
    } finally {
      setIsLoading(false);
    }
  };

  const setDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('MotDePasse2026!');
  };

  return (
    <div className="max-w-md mx-auto space-y-6 animate-enter">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-brand-400 flex items-center justify-center text-white mx-auto shadow-glow">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Connexion à votre espace
        </h1>
        <p className="text-xs text-slate-500">
          Accédez à vos signalements, tableaux de bord ou console de modération
        </p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Adresse Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre.email@exemple.ci"
                required
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="label-text mb-0">Mot de passe</label>
              <Link
                href="/mot-de-passe-oublie"
                className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="input-field pl-9"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full py-3 text-sm"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Se connecter'}
          </button>
        </form>

        {/* Demo Accounts Quick-Fill */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <span className="text-[11px] font-bold text-slate-500 block uppercase tracking-wider">
            Comptes de Démonstration (Rôles) :
          </span>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setDemoAccount('citoyen@example.ci')}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-brand-50 hover:text-brand-700 text-left font-medium transition-colors border border-slate-200 dark:border-slate-700"
            >
              🙋 Citoyen
            </button>
            <button
              type="button"
              onClick={() => setDemoAccount('syndic@riviera-golf.ci')}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-brand-50 hover:text-brand-700 text-left font-medium transition-colors border border-slate-200 dark:border-slate-700"
            >
              🏢 Syndic Résidence
            </button>
            <button
              type="button"
              onClick={() => setDemoAccount('moderateur@alerte-residence.ci')}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-brand-50 hover:text-brand-700 text-left font-medium transition-colors border border-slate-200 dark:border-slate-700"
            >
              🛡️ Modérateur
            </button>
            <button
              type="button"
              onClick={() => setDemoAccount('admin@alerte-residence.ci')}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-brand-50 hover:text-brand-700 text-left font-medium transition-colors border border-slate-200 dark:border-slate-700"
            >
              ⚡ Administrateur
            </button>
          </div>
        </div>

        <div className="text-center pt-2 text-xs text-slate-500">
          Pas encore de compte ?{' '}
          <Link href="/inscription" className="font-bold text-brand-600 dark:text-brand-400 hover:underline">
            Créer un compte citoyen ou syndic
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <ConnexionForm />
    </Suspense>
  );
}
