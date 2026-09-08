'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, User, Phone, Sparkles, AlertTriangle, Building2 } from 'lucide-react';
import { useAuth } from '../../lib/auth/context';
import { useDictionary } from '../../lib/i18n/context';
import { authDictionary } from '../../lib/i18n/dictionaries/auth';
import { UserRole, RegisterSchema } from '@alerte-residence/shared';

type AccountType = 'client' | 'proprietaire' | 'agence';

function InscriptionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const t = useDictionary(authDictionary).register;

  const type: AccountType = (['client', 'proprietaire', 'agence'].includes(searchParams.get('type') || '')
    ? (searchParams.get('type') as AccountType)
    : 'client');

  const role = type === 'agence' ? UserRole.AGENCY_STAFF : type === 'proprietaire' ? UserRole.OWNER : UserRole.TRAVELER;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [commune, setCommune] = useState('Cocody');
  const [agencyName, setAgencyName] = useState('');
  const [agencyLicenseNumber, setAgencyLicenseNumber] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const title = type === 'agence' ? t.titleAgence : type === 'proprietaire' ? t.titleProprietaire : t.titleClient;
  const subtitle = type === 'agence' ? t.subtitleAgence : type === 'proprietaire' ? t.subtitleProprietaire : t.subtitleClient;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const dto = {
      fullName,
      email,
      phone: phone || undefined,
      password,
      role,
      commune: commune || undefined,
      agencyName: type === 'agence' ? agencyName : undefined,
      agencyLicenseNumber: type === 'agence' ? agencyLicenseNumber : undefined,
    };

    const validation = RegisterSchema.safeParse(dto);
    if (!validation.success) {
      setErrorMsg(validation.error.issues[0]?.message || 'Formulaire invalide.');
      return;
    }

    setIsLoading(true);
    try {
      await register(validation.data);
      router.push('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'inscription.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6 animate-enter">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center text-white mx-auto shadow-glow">
          {type === 'agence' ? <Building2 className="w-7 h-7" /> : <Sparkles className="w-7 h-7" />}
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{title}</h1>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-coast-50 text-coast-800 border border-coast-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-coast-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">{t.fullName} *</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Kouamé Jean"
                required
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="label-text">{t.email} *</label>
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
            <label className="label-text">{t.phone}</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ex: 0701020304"
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="label-text">{t.commune}</label>
            <input
              type="text"
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              placeholder="Ex: Cocody"
              className="input-field"
            />
          </div>

          {type === 'agence' && (
            <>
              <div>
                <label className="label-text">{t.agencyName} *</label>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder="Ex: Riviera Conciergerie"
                  required
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text">{t.agencyLicenseNumber} *</label>
                <input
                  type="text"
                  value={agencyLicenseNumber}
                  onChange={(e) => setAgencyLicenseNumber(e.target.value)}
                  placeholder="Ex: MCU-2026-00123"
                  required
                  className="input-field"
                />
              </div>
            </>
          )}

          <div>
            <label className="label-text">{t.password} *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={8}
                className="input-field pl-9"
              />
            </div>
          </div>

          <button type="submit" disabled={isLoading} className="btn-accent w-full py-3 text-sm">
            {isLoading ? t.submitting : t.submit}
          </button>
        </form>

        <div className="text-center pt-2 text-xs text-slate-500">
          {t.hasAccount}{' '}
          <Link href="/connexion" className="font-bold text-brand-600 hover:underline">
            {t.login}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense fallback={null}>
      <InscriptionForm />
    </Suspense>
  );
}
