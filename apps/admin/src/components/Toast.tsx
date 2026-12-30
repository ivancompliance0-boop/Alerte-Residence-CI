'use client';

import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

type ToastTone = 'success' | 'error';
type Notify = (message: string, tone?: ToastTone) => void;

const ToastContext = createContext<Notify>(() => {});

/** Message bref de confirmation, en bas de l'écran (au-dessus de la barre d'onglets sur téléphone). */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; tone: ToastTone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const notify = useCallback<Notify>((message, tone = 'success') => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), message, tone });
    timer.current = setTimeout(() => setToast(null), tone === 'error' ? 6000 : 3500);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-8 z-[60] flex justify-center px-4 pointer-events-none" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            role="status"
            data-toast
            className="pointer-events-auto max-w-md flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-2xl bg-slate-900 text-white text-sm shadow-xl animate-enter"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="w-[18px] h-[18px] text-brand-300 shrink-0" strokeWidth={1.75} aria-hidden />
            ) : (
              <AlertTriangle className="w-[18px] h-[18px] text-ivory-300 shrink-0" strokeWidth={1.75} aria-hidden />
            )}
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
