import { describe, it, expect } from 'vitest';
import { formatCfa, formatDateFr } from '../lib/utils';
import { CategoryCode, ReportSeverity, UserRole } from '@alerte-residence/shared';

describe('Web App Utilities & Integration Tests', () => {
  it('formats CFA currency amounts with proper currency suffix', () => {
    const formatted = formatCfa(25000);
    expect(formatted).toContain('25');
    expect(formatted).toContain('FCFA');
  });

  it('formats French dates correctly', () => {
    const dateStr = '2026-08-30T10:00:00.000Z';
    const formatted = formatDateFr(dateStr);
    expect(formatted).toBeTruthy();
    expect(formatted).not.toBe('—');
  });
});
