'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { PaymentMethod } from '@alerte-residence/shared';
import { PAYMENT_METHODS } from '../lib/payments';

/** Choix du moyen de paiement : une ligne par opérateur, comme dans une application de paiement. */
export function PaymentMethodPicker({
  value,
  onChange,
  methods = PAYMENT_METHODS.map((m) => m.id),
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  methods?: PaymentMethod[];
}) {
  return (
    <div role="radiogroup" aria-label="Moyen de paiement" className="rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden bg-white">
      {PAYMENT_METHODS.filter((m) => methods.includes(m.id)).map((method) => {
        const active = value === method.id;
        return (
          <button
            key={method.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(method.id)}
            className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors ${active ? 'bg-brand-50/70' : 'hover:bg-sand-50'}`}
          >
            <span
              className="w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-semibold text-white shrink-0"
              style={{ backgroundColor: method.color, color: method.id === PaymentMethod.MTN_MOMO ? '#1e293b' : undefined }}
              aria-hidden
            >
              {method.short}
            </span>
            <span className="flex-1 text-[15px] text-slate-900">{method.label}</span>
            <span className={`w-5 h-5 rounded-full border flex items-center justify-center ${active ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300'}`} aria-hidden>
              {active && <Check className="w-3 h-3" strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
