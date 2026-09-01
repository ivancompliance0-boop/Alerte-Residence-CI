'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert, Lock, Mail, User, Phone, Building, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../lib/auth/context';
import { UserRole } from '@alerte-residence/shared';

export default function InscriptionPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.CITIZEN);
  const [commune, setCommune] = useState('Cocody');
  const [residenceName, setResidenceName] = useState('');
  const [organizationName, setOrganizationName] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !password) {
      setErrorMsg('Veuillez renseigner tous les champs obligatoires.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);

    try {
      await register({
        fullName,
        email,
        phone: phone || undefined,
        password,
        role,
        commune,
        residenceName: residenceName || undefined,
        organizationName: organizationName || undefined,
      });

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
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-brand-400 flex items-center justify-center text-white mx-auto shadow-glow">
          <Sparkles className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Créer votre compte
        </h1>
        <p className="text-xs text-slate-500">
          Rejoignez le réseau citoyen et résidentiel de vigilance en Côte d&apos;Ivoire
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
          {/* Rôle selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole(UserRole.CITIZEN)}
              className={`p-2.5 rounded-xl text-xs font-bold border transition-all ${
                role === UserRole.CITIZEN
                  ? 'bg-brand-50 border-brand-500 text-brand-800 dark:bg-brand-950 dark:text-brand-300 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600'
              }`}
            >
              🙋 Citoyen / Résident
            </button>
            <button
              type="button"
              onClick={() => setRole(UserRole.ORG_MEMBER)}
              className={`p-2.5 rounded-xl text-xs font-bold border transition-all ${
                role === UserRole.ORG_MEMBER
                  ? 'bg-brand-50 border-brand-500 text-brand-800 dark:bg-brand-950 dark:text-brand-300 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600'
              }`}
            >
              🏢 Syndic / Organisme
            </button>
          </div>

          <div>
            <label className="label-text">Nom et Prénom(s) *</label>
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
            <label className="label-text">Adresse Email *</label>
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
            <label className="label-text">Numéro de téléphone (WhatsApp / SMS)</label>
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

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label-text">Commune</label>
              <input
                type="text"
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
                placeholder="Ex: Cocody"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Résidence</label>
              <input
                type="text"
                value={residenceName}
                onChange={(e) => setResidenceName(e.target.value)}
                placeholder="Ex: Cité des Arts"
                className="input-field"
              />
            </div>
          </div>

          {role === UserRole.ORG_MEMBER && (
            <div>
              <label className="label-text">Nom de la copropriété ou société</label>
              <input
                type="text"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Ex: Syndic Résidence Riviera"
                className="input-field"
              />
            </div>
          )}

          <div>
            <label className="label-text">Mot de passe (Min 8 caractères) *</label>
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

          <button
            type="submit"
            disabled={isLoading}
            className="btn-accent w-full py-3 text-sm"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Créer mon compte'}
          </button>
        </form>

        <div className="text-center pt-2 text-xs text-slate-500">
          Vous avez déjà un compte ?{' '}
          <Link href="/connexion" className="font-bold text-brand-600 dark:text-brand-400 hover:underline">
            Se connecter
          </Link>
        </div>
      </div>
    </div>
  );
}
