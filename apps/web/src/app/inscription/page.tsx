'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BadgeCheck, Building2, KeyRound, Loader2, Luggage, Mail, MapPin, Phone, User } from 'lucide-react';
import { CI_COMMUNES, UserRole, RegisterSchema } from '@alerte-residence/shared';
import { AuthShell } from '../../components/AuthShell';
import { Field, FormError, PasswordField } from '../../components/FormFields';
import { useAuth } from '../../lib/auth/context';
import { useDictionary } from '../../lib/i18n/context';
import { authDictionary } from '../../lib/i18n/dictionaries/auth';

type AccountType = 'client' | 'proprietaire' | 'agence';

const TYPES: { key: AccountType; icon: typeof Luggage }[] = [
  { key: 'client', icon: Luggage },
  { key: 'proprietaire', icon: KeyRound },
  { key: 'agence', icon: Building2 },
];

function InscriptionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register } = useAuth();
  const t = useDictionary(authDictionary).register;

  const requested = searchParams.get('type') || '';
  const type: AccountType = (['client', 'proprietaire', 'agence'] as string[]).includes(requested) ? (requested as AccountType) : 'client';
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
      router.push(type === 'client' ? '/' : '/proprietaire/annonces');
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'inscription.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell title={t.titleClient} subtitle={subtitle} mode="register">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Type de compte */}
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.accountType}>
          {TYPES.map(({ key, icon: Icon }) => {
            const active = type === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => router.replace(`/inscription?type=${key}`, { scroll: false })}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-2xl border text-[13px] font-medium transition-colors ${
                  active ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-brand-700' : 'text-slate-400'}`} strokeWidth={1.75} aria-hidden />
                {t.types[key]}
              </button>
            );
          })}
        </div>

        <FormError>{errorMsg}</FormError>

        <Field label={t.fullName} icon={User} type="text" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Kouamé Jean" required />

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

        <div className="grid grid-cols-2 gap-3">
          <Field label={t.phone} icon={Phone} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0701020304" />
          <div className="min-w-0">
            <label htmlFor="commune" className="label-text">
              {t.commune}
            </label>
            <div className="relative">
              <MapPin className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} aria-hidden />
              <select id="commune" value={commune} onChange={(e) => setCommune(e.target.value)} className="input-field pl-11 appearance-none">
                {CI_COMMUNES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {type === 'agence' && (
          <>
            <Field label={t.agencyName} icon={Building2} type="text" autoComplete="organization" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder="Riviera Conciergerie" required />
            <Field
              label={t.agencyLicenseNumber}
              icon={BadgeCheck}
              type="text"
              value={agencyLicenseNumber}
              onChange={(e) => setAgencyLicenseNumber(e.target.value)}
              placeholder="MCU-2026-00123"
              hint={t.licenseHint}
              required
            />
          </>
        )}

        <PasswordField
          label={t.password}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          hint={t.passwordHint}
          minLength={8}
          required
        />

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5 rounded-xl text-[15px]">
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : t.submit}
        </button>
      </form>
    </AuthShell>
  );
}

export default function InscriptionPage() {
  return (
    <Suspense fallback={null}>
      <InscriptionForm />
    </Suspense>
  );
}
