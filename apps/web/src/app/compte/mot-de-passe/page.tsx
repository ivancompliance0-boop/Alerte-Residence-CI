'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { AuthShell } from '../../../components/AuthShell';
import { FormError, FormSuccess, PasswordField } from '../../../components/FormFields';
import { RequireAuth } from '../../../components/RequireAuth';
import { apiRequest } from '../../../lib/auth/api';

function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setErrorMsg('Indiquez votre mot de passe actuel.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('Le nouveau mot de passe doit comporter au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await apiRequest<{ accessToken: string; refreshToken: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      // Les autres appareils sont déconnectés ; celui-ci reçoit de nouveaux jetons et reste connecté
      localStorage.setItem('ar_access_token', res.accessToken);
      localStorage.setItem('ar_refresh_token', res.refreshToken);
      setIsSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Le mot de passe n\'a pas pu être modifié.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Modifier mon mot de passe"
      subtitle={isSuccess ? undefined : 'Vos autres appareils seront déconnectés.'}
      back={{ href: '/compte', label: 'Retour à mon compte' }}
    >
      {isSuccess ? (
        <FormSuccess title="Votre mot de passe a été modifié.">
          <Link href="/compte" className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
            Retour à mon compte
          </Link>
        </FormSuccess>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormError>{errorMsg}</FormError>
          <PasswordField
            label="Mot de passe actuel"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="••••••••"
            required
            aside={
              <Link href="/mot-de-passe-oublie" className="text-[13px] text-brand-700 hover:underline">
                Oublié ?
              </Link>
            }
          />
          <PasswordField
            label="Nouveau mot de passe"
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="••••••••"
            hint="8 caractères minimum"
            minLength={8}
            required
          />
          <PasswordField label="Confirmer" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" minLength={8} required />
          <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : 'Enregistrer'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ModifierMotDePassePage() {
  return (
    <RequireAuth>
      <ChangePasswordForm />
    </RequireAuth>
  );
}
