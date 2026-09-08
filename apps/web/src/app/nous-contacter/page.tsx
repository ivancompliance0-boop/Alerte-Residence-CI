'use client';

import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../lib/auth/api';
import { ContactMessageSchema } from '@alerte-residence/shared';

export default function NousContacterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const validation = ContactMessageSchema.safeParse({ name, email, subject, message });
    if (!validation.success) {
      setErrorMsg(validation.error.issues[0]?.message || 'Formulaire invalide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest('/contact', {
        method: 'POST',
        body: JSON.stringify(validation.data),
      });
      setSuccessMsg(res.message);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'envoi du message.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-brand-600 flex items-center justify-center text-white mx-auto shadow-glow">
          <Mail className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900">Nous contacter</h1>
        <p className="text-xs text-slate-500">Une question, une difficulté ? Écrivez-nous, nous vous répondons rapidement.</p>
      </div>

      <div className="glass-panel p-6 sm:p-8 space-y-5">
        {successMsg && (
          <div className="p-3.5 rounded-xl bg-brand-50 text-brand-800 border border-brand-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-coast-50 text-coast-800 border border-coast-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-coast-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text">Nom *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="input-field" />
          </div>
          <div>
            <label className="label-text">Adresse email *</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-field" />
          </div>
          <div>
            <label className="label-text">Objet *</label>
            <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} required className="input-field" />
          </div>
          <div>
            <label className="label-text">Message *</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              rows={5}
              className="input-field resize-none"
            />
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-accent w-full py-3 text-sm">
            <Send className="w-4 h-4" />
            {isSubmitting ? 'Envoi...' : 'Envoyer le message'}
          </button>
        </form>
      </div>
    </div>
  );
}
