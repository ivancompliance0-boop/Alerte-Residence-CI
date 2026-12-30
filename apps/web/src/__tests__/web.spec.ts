import { describe, it, expect } from 'vitest';
import { formatCfa, formatDateFr, safeRedirect } from '../lib/utils';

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

import { isValidIvorianNumber, normalizePhone, paymentMethodLabel, PAYMENT_STATUS } from '../lib/payments';

describe('Paiements — aides de l\'interface', () => {
  it('accepte un numéro ivoirien à 10 chiffres, avec ou sans indicatif', () => {
    expect(isValidIvorianNumber('0701020304')).toBe(true);
    expect(isValidIvorianNumber('07 01 02 03 04')).toBe(true);
    expect(isValidIvorianNumber('+2250701020304')).toBe(true);
    expect(isValidIvorianNumber('002250701020304')).toBe(true);
  });

  it('refuse un numéro incomplet ou non numérique', () => {
    expect(isValidIvorianNumber('')).toBe(false);
    expect(isValidIvorianNumber('07010203')).toBe(false);
    expect(isValidIvorianNumber('07010203AB')).toBe(false);
  });

  it('retire les espaces avant l\'envoi au serveur', () => {
    expect(normalizePhone('07 01-02.03 04')).toBe('0701020304');
  });

  it('donne un libellé pour chaque moyen et chaque état de paiement', () => {
    expect(paymentMethodLabel('orange_money')).toBe('Orange Money');
    expect(paymentMethodLabel('inconnu')).toBe('Paiement');
    expect(Object.keys(PAYMENT_STATUS).sort()).toEqual(['cancelled', 'failed', 'pending', 'success']);
  });
});


describe('Destination après connexion', () => {
  it('conserve le chemin, les filtres et le fragment internes', () => {
    const target = '/recherche?city=Bouak%C3%A9#resultats';
    expect(safeRedirect(target)).toBe(target);
  });

  it('refuse les destinations externes ou ambiguës', () => {
    for (const target of [null, '', 'https://example.org', '//example.org', '/\\example.org', '/\t/example.org', '/\n/example.org']) {
      expect(safeRedirect(target)).toBe('/');
    }
  });
});
