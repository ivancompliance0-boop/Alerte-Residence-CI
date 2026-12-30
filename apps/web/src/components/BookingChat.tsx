'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageCircle, Send, ChevronDown, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../lib/auth/api';
import { useAuth } from '../lib/auth/context';
import { cn } from '../lib/utils';

interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName?: string;
  body: string;
  createdAt: string;
}

export function BookingChat({ bookingId }: { bookingId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadMessages = useCallback(() => {
    apiRequest(`/bookings/${bookingId}/messages`)
      .then(setMessages)
      .catch(() => {});
  }, [bookingId]);

  useEffect(() => {
    if (!open) return;
    loadMessages();
    const interval = setInterval(loadMessages, 5000);
    return () => clearInterval(interval);
  }, [open, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setIsSending(true);
    setErrorMsg(null);
    try {
      await apiRequest(`/bookings/${bookingId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setDraft('');
      loadMessages();
    } catch (err: any) {
      setErrorMsg(err.message || 'Échec de l\'envoi du message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 transition-colors text-xs font-semibold text-slate-700"
      >
        <span className="flex items-center gap-1.5">
          <MessageCircle className="w-3.5 h-3.5 text-brand-600" />
          Messagerie
        </span>
        <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="p-3 space-y-3">
          <div className="max-h-56 overflow-y-auto flex flex-col gap-2 pr-1">
            {messages.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-4">Aucun message pour l&apos;instant.</p>
            ) : (
              messages.map((m) => {
                const isMine = m.senderId === user?.id;
                return (
                  <div
                    key={m.id}
                    className={cn(
                      'max-w-[80%] px-3 py-1.5 rounded-xl text-xs',
                      isMine ? 'self-end bg-brand-600 text-white' : 'self-start bg-slate-100 text-slate-800',
                    )}
                  >
                    {!isMine && <p className="text-[10px] font-semibold opacity-70 mb-0.5">{m.senderName}</p>}
                    <p>{m.body}</p>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {errorMsg && (
            <div className="p-2 rounded-lg bg-coast-50 text-coast-800 border border-coast-200 text-[11px] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Écrire un message..."
              className="input-field flex-1 py-2 text-xs"
            />
            <button type="submit" disabled={isSending || !draft.trim()} className="btn-primary px-3 py-2">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
