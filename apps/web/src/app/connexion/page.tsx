'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Building2, KeyRound, Loader2, Luggage, Mail } from 'lucide-react';
import { AuthShell } from '../../components/AuthShell';
import { Field, FormError, PasswordField } from '../../components/FormFields';
import { safeRedirect } from '../../lib/utils';
import { useAuth } from '../../lib/auth/context';
import { useDictionary } from '../../lib/i18n/context';
import { authDictionary } from '../../lib/i18n/dictionaries/auth';

const DEMO_ACCOUNTS = [
  { email: 'voyageur@example.ci', label: 'Voyageur', icon: Luggage },
  { email: 'proprietaire@example.ci', label: 'Propriétaire', icon: KeyRound },
  { email: 'agence@riviera-conciergerie.ci', label: 'Agence', icon: Building2 },
];

function ConnexionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = safeRedirect(searchParams?.get('redirect'));
  const { login } = useAuth();
  const t = useDictionary(authDictionary).login;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Veuillez renseigner votre e-mail et votre mot de passe.');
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

  const showDemo = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS === 'true';

  return (
    <AuthShell title={t.title} subtitle={t.subtitle} mode="login">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormError>{errorMsg}</FormError>

        <Field
          label={t.email}
          icon={Mail}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.ci"
          required
        />

        <PasswordField
          label={t.password}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
          aside={
            <Link href="/mot-de-passe-oublie" className="text-[13px] text-brand-700 hover:underline">
              {t.forgot}
            </Link>
          }
        />

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : t.submit}
        </button>
      </form>

      {showDemo && (
        <div className="pt-5 border-t border-slate-200/80 space-y-2.5">
          <p className="text-[13px] text-slate-500">{t.demoAccounts}</p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword('MotDePasse2026!');
                }}
                className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 hover:border-brand-600 hover:text-brand-800 transition-colors"
              >
                <demo.icon className="w-4 h-4 text-slate-400" strokeWidth={1.75} aria-hidden />
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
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
