'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '../../components/AuthShell';
import { FormError, FormSuccess, PasswordField } from '../../components/FormFields';
import { apiRequest } from '../../lib/auth/api';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams?.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setErrorMsg('Ce lien est incomplet. Refaites une demande de réinitialisation.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('Le mot de passe doit comporter au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setIsSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de la réinitialisation.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell title="Nouveau mot de passe" subtitle={isSuccess ? undefined : 'Choisissez un mot de passe d\'au moins 8 caractères.'}>
      {isSuccess ? (
        <FormSuccess title="Votre mot de passe a été mis à jour.">
          <Link href="/connexion" className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
            Se connecter
          </Link>
        </FormSuccess>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormError>{errorMsg}</FormError>
          <PasswordField label="Nouveau mot de passe" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" minLength={8} required />
          <PasswordField label="Confirmer" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" minLength={8} required />
          <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : 'Enregistrer'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ReinitialiserMotDePassePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
