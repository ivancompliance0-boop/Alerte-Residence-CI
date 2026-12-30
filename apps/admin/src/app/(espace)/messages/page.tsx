'use client';

import React, { useEffect, useState } from 'react';
import { Check, Mail, Reply, RotateCcw } from 'lucide-react';
import { api } from '../../../lib/api';
import { formatDateTime } from '../../../lib/format';
import { useTodo } from '../../../lib/todo';
import { Avatar, Chips, Empty, ErrorBox, Loading, PageHeader, type ChipOption } from '../../../components/ui';
import { useToast } from '../../../components/Toast';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  handledAt: string | null;
  createdAt: string;
}

type Tab = 'todo' | 'done';

export default function MessagesPage() {
  const notify = useToast();
  const { refresh } = useTodo();
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('todo');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api<ContactMessage[]>('/contact')
      .then(setMessages)
      .catch((e) => setError(e.message));
  }, []);

  const setHandled = async (m: ContactMessage, handled: boolean) => {
    setBusyId(m.id);
    try {
      const updated = await api<ContactMessage>(`/contact/${m.id}`, { method: 'PATCH', body: JSON.stringify({ handled }) });
      setMessages((prev) => prev && prev.map((x) => (x.id === updated.id ? updated : x)));
      notify(handled ? 'Message classé dans « Traités »' : 'Message remis dans « À traiter »');
      refresh();
    } catch (e: any) {
      notify(e.message || 'Action impossible.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const todo = messages?.filter((m) => !m.handledAt) ?? [];
  const done = messages?.filter((m) => m.handledAt) ?? [];
  const shown = tab === 'todo' ? todo : done;
  const tabs: ChipOption<Tab>[] = [
    { value: 'todo', label: 'À traiter', count: messages ? todo.length : undefined },
    { value: 'done', label: 'Traités', count: messages ? done.length : undefined },
  ];

  return (
    <>
      <PageHeader title="Messages" subtitle="Messages envoyés depuis la page « Nous contacter » du site" />
      <div className="mb-4">
        <Chips label="Messages" options={tabs} value={tab} onChange={setTab} />
      </div>

      {error ? (
        <ErrorBox message={error} />
      ) : !messages ? (
        <Loading />
      ) : shown.length === 0 ? (
        <Empty icon={Mail} title={tab === 'todo' ? 'Tout est traité' : 'Aucun message traité'}>
          {tab === 'todo' ? 'Aucun message en attente de réponse.' : undefined}
        </Empty>
      ) : (
        <ul className="space-y-3">
          {shown.map((m) => (
            <li key={m.id} className="card p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <Avatar name={m.name} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[15px] text-slate-900 truncate">{m.name}</p>
                    <p className="text-xs text-slate-500 whitespace-nowrap">{formatDateTime(m.createdAt)}</p>
                  </div>
                  <p className="text-xs text-slate-500 truncate">{m.email}</p>
                </div>
              </div>
              <p className="mt-3.5 text-[15px] font-medium text-slate-900">{m.subject}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-slate-700 whitespace-pre-line">{m.message}</p>
              <div className="mt-4 grid grid-cols-[auto_1fr] sm:flex gap-2.5">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re : ${m.subject}`)}`} className="btn-secondary">
                  <Reply className="w-4 h-4" aria-hidden /> Répondre
                </a>
                {m.handledAt ? (
                  <button type="button" disabled={busyId === m.id} onClick={() => setHandled(m, false)} className="btn-secondary">
                    <RotateCcw className="w-4 h-4" aria-hidden /> Rouvrir
                  </button>
                ) : (
                  <button type="button" disabled={busyId === m.id} onClick={() => setHandled(m, true)} className="btn-primary">
                    <Check className="w-4 h-4" aria-hidden /> Marquer traité
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
