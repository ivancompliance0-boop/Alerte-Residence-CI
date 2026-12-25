'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Lock } from 'lucide-react';
import { useAuth } from '../../lib/auth';

export default function ConnexionPage() {
  const { operator, isLoading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-screen flex items-center justify-center px-4 bg-brand-900">
      <form onSubmit={handleSubmit} className="card w-full max-w-sm p-7 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-brand-600 text-white flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-extrabold">Administration</h1>
          <p className="text-xs text-slate-500">Accès réservé à l&apos;équipe Alerte Résidence</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-coast-50 text-coast-800 border border-coast-200 text-xs">{error}</div>
        )}

        <div>
          <label className="label-text" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text" htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Se connecter'}
        </button>
      </form>
    </div>
  );
}
