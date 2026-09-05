'use client';

import React from 'react';
import { BookingStatus, BOOKING_STATUS_LABELS, BOOKING_STATUS_COLORS } from '@alerte-residence/shared';
import { cn } from '../lib/utils';

interface BookingStatusBadgeProps {
  status: BookingStatus;
  className?: string;
}

export function BookingStatusBadge({ status, className }: BookingStatusBadgeProps) {
  const label = BOOKING_STATUS_LABELS[status] || status;
  const theme = BOOKING_STATUS_COLORS[status] || {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors',
        theme.bg,
        theme.text,
        theme.border,
        className,
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
      {label}
    </span>
  );
}
