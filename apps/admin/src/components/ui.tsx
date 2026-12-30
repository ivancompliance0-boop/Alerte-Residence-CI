'use client';

import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2, Search, X, type LucideIcon } from 'lucide-react';
import { initials, type Tone } from '../lib/format';
import { Sheet } from './Sheet';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5 lg:mb-7">
      <div className="min-w-0">
        <h1 className="text-[1.7rem] leading-tight lg:text-[2.1rem] text-slate-900">{title}</h1>
        {subtitle && <p className="hidden sm:block text-sm text-slate-500 mt-1.5">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex justify-center py-20" role="status" aria-label="Chargement">
      <Loader2 className="w-6 h-6 animate-spin text-brand-600" aria-hidden />
    </div>
  );
}

export function Empty({ icon: Icon = Inbox, title, children }: { icon?: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="card px-6 py-14 text-center">
      <span className="w-12 h-12 rounded-full bg-sand-100 text-slate-500 flex items-center justify-center mx-auto">
        <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="mt-4 text-[15px] text-slate-900">{title}</p>
      {children && <p className="mt-1 text-sm text-slate-500">{children}</p>}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div role="alert" className="p-4 rounded-2xl flex items-start gap-2.5 text-sm text-coast-800 border border-coast-200 bg-coast-50">
      <AlertTriangle className="w-[18px] h-[18px] text-coast-500 shrink-0 mt-px" strokeWidth={1.75} aria-hidden />
      {message}
    </div>
  );
}

const TONES: Record<Tone, { pill: string; dot: string }> = {
  green: { pill: 'bg-brand-50 text-brand-800', dot: 'bg-brand-500' },
  amber: { pill: 'bg-ivory-50 text-ivory-800', dot: 'bg-ivory-500' },
  red: { pill: 'bg-coast-50 text-coast-700', dot: 'bg-coast-500' },
  slate: { pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  blue: { pill: 'bg-sky-50 text-sky-800', dot: 'bg-sky-500' },
};

/** Statut : une pastille de couleur et un mot. */
export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap', TONES[tone].pill)}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', TONES[tone].dot)} aria-hidden />
      {children}
    </span>
  );
}

export function Avatar({ name, className }: { name: string | null | undefined; className?: string }) {
  return (
    <span
      className={clsx('shrink-0 w-10 h-10 rounded-full bg-sand-100 text-brand-800 flex items-center justify-center text-[13px] font-medium', className)}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export interface ChipOption<V extends string> {
  value: V;
  label: string;
  count?: number;
}

/** Filtres en pastilles : la rangée défile au doigt sur téléphone. */
export function Chips<V extends string>({ options, value, onChange, label }: { options: ChipOption<V>[]; value: V; onChange: (value: V) => void; label: string }) {
  return (
    <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label={label}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={clsx(
              'inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 rounded-full text-[13px] font-medium border transition-colors',
              active ? 'bg-brand-700 border-brand-700 text-white' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
            )}
          >
            {o.label}
            {o.count !== undefined && (
              <span className={clsx('tabular-nums text-xs', active ? 'text-white/75' : 'text-slate-400')}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Recherche : se lance toute seule après une courte pause de frappe, ou tout de suite avec Entrée. */
export function SearchBox({ onSearch, placeholder, className }: { onSearch: (query: string) => void; placeholder: string; className?: string }) {
  const [text, setText] = useState('');
  const first = useRef(true);
  const latest = useRef(onSearch);
  latest.current = onSearch;

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => latest.current(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <form
      role="search"
      className={clsx('relative', className)}
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(text.trim());
      }}
    >
      <Search className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} aria-hidden />
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        enterKeyHint="search"
        className="input-field pl-11 pr-11"
      />
      {text && (
        <button
          type="button"
          onClick={() => setText('')}
          aria-label="Effacer la recherche"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden />
        </button>
      )}
    </form>
  );
}

export function Pagination({ page, totalPages, total, unit, onPage }: { page: number; totalPages: number; total: number; unit: [string, string]; onPage: (page: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 mt-4 text-sm text-slate-500">
      <p>
        <span className="tabular-nums text-slate-900">{total.toLocaleString('fr-FR')}</span> {total > 1 ? unit[1] : unit[0]}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Page précédente" className="btn-secondary btn-sm !px-2.5">
            <ChevronLeft className="w-4 h-4" aria-hidden />
          </button>
          <span className="px-2 tabular-nums">
            {page} / {totalPages}
          </span>
          <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Page suivante" className="btn-secondary btn-sm !px-2.5">
            <ChevronRight className="w-4 h-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

/** Montant en grand, unité en petit : le chiffre tient sur une ligne même dans une demi-colonne de téléphone. */
export function Money({ amount }: { amount: number }) {
  return (
    <>
      <span className="whitespace-nowrap">{amount.toLocaleString('fr-FR')}</span> <span className="font-sans text-sm text-slate-500">FCFA</span>
    </>
  );
}

/** Chiffre clé de l'accueil et des résumés. */
export function Stat({ icon: Icon, label, value, hint, tone = 'green' }: { icon: LucideIcon; label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: 'green' | 'amber' | 'red' | 'slate' }) {
  const badge = {
    green: 'bg-brand-50 text-brand-700',
    amber: 'bg-ivory-50 text-ivory-700',
    red: 'bg-coast-50 text-coast-600',
    slate: 'bg-sand-100 text-slate-600',
  }[tone];
  return (
    <div className="card p-4 sm:p-5 min-w-0">
      <div className="flex items-center gap-2.5">
        <span className={clsx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', badge)}>
          <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden />
        </span>
        <p className="text-[13px] text-slate-500 leading-tight">{label}</p>
      </div>
      <p className="mt-3 font-display text-[1.65rem] sm:text-3xl leading-none text-slate-900 tabular-nums">{value}</p>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}

/** Demande de confirmation : monte du bas sur téléphone, au centre sur ordinateur. */
export function ConfirmSheet({ open, onClose, title, children, confirmLabel, danger, busy, disabled, onConfirm }: ConfirmSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button type="button" onClick={onConfirm} disabled={busy || disabled} className={danger ? 'btn-danger-solid' : 'btn-primary'}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="text-[15px] text-slate-600 leading-relaxed space-y-4">{children}</div>
    </Sheet>
  );
}
