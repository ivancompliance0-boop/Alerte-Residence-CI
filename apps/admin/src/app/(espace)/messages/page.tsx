'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { formatDate } from '../../../lib/format';
import { PageHeader, Loading, Empty, ErrorBox } from '../../../components/ui';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<ContactMessage[]>('/contact')
      .then(setMessages)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <PageHeader title="Messages de contact" subtitle="Messages envoyés depuis la page « Nous contacter »" />
      {error ? (
        <ErrorBox message={error} />
      ) : !messages ? (
        <Loading />
      ) : messages.length === 0 ? (
        <Empty>Aucun message reçu.</Empty>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <article key={m.id} className="card p-4 space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">{m.subject}</p>
                <p className="text-[11px] text-slate-500">{formatDate(m.createdAt)}</p>
              </div>
              <p className="text-xs text-slate-500">
                {m.name} ·{' '}
                <a href={`mailto:${m.email}`} className="text-brand-700 hover:underline">
                  {m.email}
                </a>
              </p>
              <p className="text-sm text-slate-700 whitespace-pre-line">{m.message}</p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
