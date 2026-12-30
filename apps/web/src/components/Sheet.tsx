'use client';

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Ligne discrète sous le titre. */
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  /** Zone fixe en bas (bouton principal). */
  footer?: React.ReactNode;
}

/**
 * Panneau modal : il monte du bas de l'écran sur téléphone (comme dans une application)
 * et s'affiche au centre sur ordinateur. Échap ou un toucher à côté le referme.
 */
export function Sheet({ open, onClose, title, subtitle, children, footer }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <button type="button" aria-label="Fermer" onClick={onClose} className="absolute inset-0 bg-slate-950/50 animate-fade-in cursor-default" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full min-w-0 max-w-full sm:max-w-lg max-h-[92dvh] flex flex-col bg-white rounded-t-[1.75rem] sm:rounded-3xl shadow-2xl animate-sheet-up sm:animate-enter focus:outline-none"
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center" aria-hidden>
          <span className="w-10 h-1 rounded-full bg-slate-200" />
        </div>
        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-3 sm:pt-6 pb-3">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl text-slate-900">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="shrink-0 w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-7 pb-5">{children}</div>
        {footer && <div className="border-t border-slate-100 px-5 sm:px-7 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
