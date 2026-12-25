import React from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex justify-center py-16">
      <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="card p-10 text-center text-sm text-slate-500">{children}</div>;
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="card p-4 flex items-center gap-2 text-sm text-coast-700 border-coast-200 bg-coast-50">
      <AlertTriangle className="w-4 h-4 shrink-0" />
      {message}
    </div>
  );
}
