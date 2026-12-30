'use client';

import React, { useId, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Lock, type LucideIcon } from 'lucide-react';

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>;

interface FieldProps extends InputProps {
  label: string;
  icon?: LucideIcon;
  hint?: string;
  /** Élément placé à droite du libellé (ex. « Mot de passe oublié ? »). */
  aside?: React.ReactNode;
  /** Bouton placé dans le champ, à droite. */
  trailing?: React.ReactNode;
}

/** Champ de formulaire : libellé court, icône, grande zone de saisie sous le doigt. */
export function Field({ label, icon: Icon, hint, aside, trailing, id, ...input }: FieldProps) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-1.5">
        <label htmlFor={fieldId} className="label-text !mb-0">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        {Icon && <Icon className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} aria-hidden />}
        <input id={fieldId} {...input} className={`input-field ${Icon ? 'pl-11' : ''} ${trailing ? 'pr-12' : ''}`} />
        {trailing && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
      {hint && <p className="text-xs text-slate-500 mt-1.5">{hint}</p>}
    </div>
  );
}

/** Champ mot de passe avec bouton « afficher / masquer ». */
export function PasswordField({ label, ...input }: Omit<FieldProps, 'type' | 'icon' | 'trailing'>) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...input}
      label={label}
      icon={Lock}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
        >
          {visible ? <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden /> : <Eye className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden />}
        </button>
      }
    />
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="p-3.5 rounded-xl bg-coast-50 text-coast-800 border border-coast-200 text-sm flex items-start gap-2.5">
      <AlertTriangle className="w-[18px] h-[18px] text-coast-500 shrink-0 mt-px" strokeWidth={1.75} aria-hidden />
      <span>{children}</span>
    </div>
  );
}

export function FormSuccess({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200/80 p-6 text-center space-y-4">
      <span className="w-12 h-12 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="text-[15px] text-slate-800">{title}</p>
      {children}
    </div>
  );
}
