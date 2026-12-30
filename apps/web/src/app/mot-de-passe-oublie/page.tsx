'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2, Mail } from 'lucide-react';
import { AuthShell } from '../../components/AuthShell';
import { Field, FormError, FormSuccess } from '../../components/FormFields';
import { apiRequest } from '../../lib/auth/api';

export default function MotDePasseOubliePage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successData, setSuccessData] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSuccessData(res);
    } catch (err: any) {
      setErrorMsg(err.message || 'Une erreur est survenue.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Mot de passe oublié ?"
      subtitle={successData ? undefined : 'Indiquez votre e-mail : nous vous envoyons un lien.'}
      back={{ href: '/connexion', label: 'Retour à la connexion' }}
    >
      {successData ? (
        <FormSuccess title={successData.message}>
          {successData.devResetToken && (
            <div className="p-3.5 rounded-xl bg-ivory-50 border border-ivory-300 text-[13px] space-y-2.5">
              <p className="text-ivory-900">Mode test : lien direct</p>
              <Link href={`/reinitialiser-mot-de-passe?token=${successData.devResetToken}`} className="btn-primary w-full">
                Réinitialiser maintenant
              </Link>
            </div>
          )}
          <Link href="/connexion" className="btn-secondary w-full">
            Retour à la connexion
          </Link>
        </FormSuccess>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormError>{errorMsg}</FormError>
          <Field
            label="E-mail"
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
          <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : 'Recevoir le lien'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
