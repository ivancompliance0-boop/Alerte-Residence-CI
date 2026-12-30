import { describe, it, expect, vi, afterEach } from 'vitest';
import { ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

vi.mock('../../../database/entities', () => ({
  Payment: class Payment {},
  Subscription: class Subscription {},
  User: class User {},
  Organization: class Organization {},
  Booking: class Booking {},
  Notification: class Notification {},
  PropertyBoost: class PropertyBoost {},
}));

import { PaymentsService } from '../payments.service';
import { MockGateway } from '../gateways/mock.gateway';
import { CinetPayGateway, CINETPAY_SIGNED_FIELDS, computeCinetPayToken } from '../gateways/cinetpay.gateway';

const ENV_KEYS = ['NODE_ENV', 'PAYMENT_DRIVER', 'ALLOW_MOCK_PAYMENTS_IN_PROD'] as const;
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

function buildService(env: Partial<Record<(typeof ENV_KEYS)[number], string>>) {
  for (const k of ENV_KEYS) delete process.env[k];
  Object.assign(process.env, env);

  const findOne = vi.fn().mockResolvedValue(null);
  const dataSource = { getRepository: () => ({ findOne, save: vi.fn() }) };
  const service = new PaymentsService(
    dataSource as any,
    new CinetPayGateway(),
    new MockGateway(),
    { log: vi.fn() } as any,
  );
  return { service, findOne };
}

describe('PaymentsService — passerelle simulée', () => {
  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  describe('en production sans consentement explicite', () => {
    const env = { NODE_ENV: 'production', PAYMENT_DRIVER: 'mock' };

    it('refuse le simulateur public', async () => {
      const { service, findOne } = buildService(env);
      await expect(service.simulateMockPayment('ARCI_X', true)).rejects.toBeInstanceOf(ForbiddenException);
      expect(findOne).not.toHaveBeenCalled();
    });

    it('rejette un webhook non signé sans toucher aux paiements', async () => {
      const { service, findOne } = buildService(env);
      const res = await service.handleWebhook({}, { cpm_trans_id: 'ARCI_X', status: 'ACCEPTED' });
      expect(res).toEqual({ status: 'rejected' });
      expect(findOne).not.toHaveBeenCalled();
    });

    it('bloque toute nouvelle opération payante', () => {
      const { service } = buildService(env);
      expect(() => service.assertPaymentsAvailable()).toThrow(ServiceUnavailableException);
    });

    it('ignore l\'ancien drapeau ALLOW_MOCK_PAYMENTS', async () => {
      const { service } = buildService(env);
      process.env.ALLOW_MOCK_PAYMENTS = 'true';
      try {
        await expect(service.simulateMockPayment('ARCI_X', true)).rejects.toBeInstanceOf(ForbiddenException);
      } finally {
        delete process.env.ALLOW_MOCK_PAYMENTS;
      }
    });
  });

  it('autorise le simulateur en production si ALLOW_MOCK_PAYMENTS_IN_PROD=true (démo)', async () => {
    const { service, findOne } = buildService({
      NODE_ENV: 'production',
      PAYMENT_DRIVER: 'mock',
      ALLOW_MOCK_PAYMENTS_IN_PROD: 'true',
    });
    expect(() => service.assertPaymentsAvailable()).not.toThrow();
    await expect(service.simulateMockPayment('ARCI_X', true)).resolves.toEqual({ status: 'not_found' });
    expect(findOne).toHaveBeenCalled();
  });

  it('autorise le simulateur en développement', async () => {
    const { service } = buildService({ NODE_ENV: 'development', PAYMENT_DRIVER: 'mock' });
    await expect(service.simulateMockPayment('ARCI_X', true)).resolves.toEqual({ status: 'not_found' });
  });

  it('refuse le simulateur quand la vraie passerelle CinetPay est active', async () => {
    const { service } = buildService({ NODE_ENV: 'development', PAYMENT_DRIVER: 'cinetpay' });
    await expect(service.simulateMockPayment('ARCI_X', true)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('MockGateway — statut du paiement simulé', () => {
  const gateway = new MockGateway();

  it('traite un paiement simulé comme refusé quand le simulateur envoie REFUSED', async () => {
    const res = await gateway.verifyWebhook({}, { transactionReference: 'ARCI_X', status: 'REFUSED', cpm_trans_status: 'REFUSED' });
    expect(res.status).toBe('failed');
  });

  it('accepte aussi l\'ancien libellé FAILED', async () => {
    const res = await gateway.verifyWebhook({}, { transactionReference: 'ARCI_X', status: 'FAILED' });
    expect(res.status).toBe('failed');
  });

  it('valide un paiement simulé accepté', async () => {
    const res = await gateway.verifyWebhook({}, { transactionReference: 'ARCI_X', status: 'ACCEPTED', cpm_trans_status: 'ACCEPTED' });
    expect(res.status).toBe('success');
  });
});

describe('PaymentsService.handleWebhook — ancien paiement de séjour', () => {
  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  it('enregistre le paiement sans modifier de réservation ni d\'abonnement (le séjour ne se paie plus en ligne)', async () => {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.PAYMENT_DRIVER = 'mock';

    const payment: any = { id: 'pay-1', bookingId: 'booking-1', transactionReference: 'ARCI_BK_X' };
    const save = vi.fn(async (e: any) => e);
    const repo = { findOne: vi.fn().mockResolvedValue(payment), save };
    const audit = { log: vi.fn() };
    const service = new PaymentsService({ getRepository: () => repo } as any, new CinetPayGateway(), new MockGateway(), audit as any);

    const res = await service.handleWebhook({}, { transactionReference: 'ARCI_BK_X', status: 'ACCEPTED' });

    expect(res).toEqual({ status: 'processed', paymentStatus: 'success' });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(payment);
    expect(audit.log).not.toHaveBeenCalled();
  });

  it('n\'expose plus de paiement de séjour', () => {
    expect((PaymentsService.prototype as any).createBookingCheckout).toBeUndefined();
  });
});

describe('CinetPayGateway — notification signée puis vérifiée', () => {
  const CINETPAY_ENV = ['CINETPAY_API_KEY', 'CINETPAY_SITE_ID', 'CINETPAY_WEBHOOK_SECRET'] as const;
  const saved = Object.fromEntries(CINETPAY_ENV.map((k) => [k, process.env[k]]));

  function gatewayWith(checkResponse: any | Error, ok = true) {
    process.env.CINETPAY_API_KEY = 'cle-api';
    process.env.CINETPAY_SITE_ID = '123456';
    process.env.CINETPAY_WEBHOOK_SECRET = 'cle-secrete';
    const fetchMock = vi.fn(async () => {
      if (checkResponse instanceof Error) throw checkResponse;
      return { ok, json: async () => checkResponse } as any;
    });
    vi.stubGlobal('fetch', fetchMock);
    return { gateway: new CinetPayGateway(), fetchMock };
  }

  const notification = {
    cpm_site_id: '123456',
    cpm_trans_id: 'ARCI_1',
    cpm_trans_date: '2026-12-25 10:00:00',
    cpm_amount: '25000',
    cpm_currency: 'XOF',
    signature: 'sig',
    payment_method: 'OM',
    cel_phone_num: '0701020304',
    cpm_phone_prefixe: '225',
    cpm_language: 'fr',
    cpm_version: 'V4',
    cpm_payment_config: 'SINGLE',
    cpm_page_action: 'PAYMENT',
    cpm_custom: '',
    cpm_designation: 'Abonnement',
    cpm_error_message: '',
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const k of CINETPAY_ENV) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it('exige le site et la référence signée avant toute requête', async () => {
    const { gateway, fetchMock } = gatewayWith({});
    for (const body of [
      { ...notification, cpm_site_id: undefined },
      { ...notification, cpm_site_id: ['123456'] },
      { ...notification, cpm_trans_id: '', transaction_id: 'ARCI_1' },
      { ...notification, cpm_trans_id: ['ARCI_1'] },
    ]) {
      const headers = { 'x-token': computeCinetPayToken(body, 'cle-secrete') };
      expect((await gateway.verifyWebhook(headers, body)).isValid).toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('laisse en attente une confirmation incomplète ou incohérente', async () => {
    const headers = { 'x-token': computeCinetPayToken(notification, 'cle-secrete') };
    for (const detail of [
      {}, { amount: 0 }, { amount: -1 }, { amount: '25000.01' }, { amount: '25000abc' },
      { amount: [25000] }, { amount: '9007199254740992' },
      { amount: 25000, currency: 'EUR' }, { amount: 25000, transaction_id: 'ARCI_2' },
    ]) {
      const { gateway } = gatewayWith({ code: '00', data: { status: 'ACCEPTED', ...detail } });
      expect((await gateway.verifyWebhook(headers, notification)).status).toBe('pending');
    }
  });

  it('ignore une erreur HTTP même si son contenu indique un succès', async () => {
    const { gateway } = gatewayWith({ code: '00', data: { status: 'ACCEPTED', amount: 25000 } }, false);
    expect(await gateway.checkTransaction('ARCI_1')).toBeNull();
  });

  it('accepte des francs entiers avec une partie décimale nulle', async () => {
    const data = { status: 'ACCEPTED', amount: '25000.00', currency: 'XOF', transaction_id: 'ARCI_1' };
    const { gateway } = gatewayWith({ code: '00', data });
    expect(await gateway.checkTransaction('ARCI_1')).toMatchObject({ status: 'success', amountCfa: 25000 });
  });

  it('signe la concaténation des champs dans l\'ordre prévu', () => {
    const crypto = require('crypto');
    const expected = crypto
      .createHmac('sha256', 'cle-secrete')
      .update(CINETPAY_SIGNED_FIELDS.map((f) => (notification as any)[f]).join(''))
      .digest('hex');
    expect(computeCinetPayToken(notification, 'cle-secrete')).toBe(expected);
    expect(computeCinetPayToken({ ...notification, cpm_amount: '1' }, 'cle-secrete')).not.toBe(expected);
  });

  it('rejette une signature fausse sans interroger la passerelle', async () => {
    const { gateway, fetchMock } = gatewayWith({ code: '00', data: { status: 'ACCEPTED', amount: '25000' } });
    const res = await gateway.verifyWebhook({ 'x-token': 'faux' }, notification);
    expect(res.isValid).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejette une notification sans signature', async () => {
    const { gateway } = gatewayWith({ code: '00', data: { status: 'ACCEPTED' } });
    expect((await gateway.verifyWebhook({}, notification)).isValid).toBe(false);
  });

  it('valide le paiement quand la signature est bonne ET que la passerelle confirme', async () => {
    const { gateway, fetchMock } = gatewayWith({ code: '00', message: 'SUCCES', data: { status: 'ACCEPTED', amount: '25000', operator_id: 'OP1' } });
    const res = await gateway.verifyWebhook({ 'x-token': computeCinetPayToken(notification, 'cle-secrete') }, notification);
    expect(res).toMatchObject({ isValid: true, status: 'success', amountCfa: 25000, transactionReference: 'ARCI_1' });
    expect(JSON.parse((fetchMock.mock.calls[0] as any)[1].body)).toEqual({ apikey: 'cle-api', site_id: '123456', transaction_id: 'ARCI_1' });
  });

  it('ne valide pas un paiement que la passerelle dit refusé, même si la notification est authentique', async () => {
    const { gateway } = gatewayWith({ code: '600', message: 'PAYMENT_FAILED', data: { status: 'REFUSED', amount: '25000' } });
    const res = await gateway.verifyWebhook({ 'x-token': computeCinetPayToken(notification, 'cle-secrete') }, notification);
    expect(res).toMatchObject({ isValid: true, status: 'failed' });
  });

  it('laisse le paiement en attente si la passerelle est injoignable', async () => {
    const { gateway } = gatewayWith(new Error('réseau'));
    const res = await gateway.verifyWebhook({ 'x-token': computeCinetPayToken(notification, 'cle-secrete') }, notification);
    expect(res).toMatchObject({ isValid: true, status: 'pending' });
  });

  it('ignore une notification destinée à un autre site', async () => {
    const { gateway } = gatewayWith({ code: '00', data: { status: 'ACCEPTED' } });
    const other = { ...notification, cpm_site_id: '999' };
    const res = await gateway.verifyWebhook({ 'x-token': computeCinetPayToken(other, 'cle-secrete') }, other);
    expect(res.isValid).toBe(false);
  });
});

describe('PaymentsService — suivi d\'un paiement d\'abonnement', () => {
  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  function build(overrides: Record<string, any> = {}) {
    for (const k of ENV_KEYS) delete process.env[k];
    process.env.PAYMENT_DRIVER = 'mock';
    const subscription: any = { id: 'sub-1', userId: 'owner-1', organizationId: null, plan: 'pro_argent', durationMonths: 1, status: 'pending' };
    const payment: any = {
      id: 'pay-1',
      subscriptionId: 'sub-1',
      subscription,
      amountCfa: 25000,
      paymentMethod: 'wave',
      status: 'pending',
      transactionReference: 'ARCI_1',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
    const owner: any = { id: 'owner-1' };
    const save = vi.fn(async (e: any) => e);
    const repo = { findOne: vi.fn(async ({ where }: any) => (where.transactionReference ? payment : owner)), save, create: (d: any) => d };
    const audit = { log: vi.fn() };
    const service = new PaymentsService({ getRepository: () => repo } as any, new CinetPayGateway(), new MockGateway(), audit as any);
    return { service, payment, subscription, owner, audit };
  }

  it('active l\'abonnement à la notification de succès', async () => {
    const { service, payment, subscription, owner } = build();
    await service.handleWebhook({}, { transactionReference: 'ARCI_1', status: 'ACCEPTED' });
    expect(payment.status).toBe('success');
    expect(subscription.status).toBe('active');
    expect(owner.subscriptionPlan).toBe('pro_argent');
    expect(owner.premiumUntil).toBeInstanceOf(Date);
  });

  it('ne rétrograde jamais un paiement déjà validé (notification rejouée ou contradictoire)', async () => {
    const { service, payment, subscription, audit } = build();
    await service.handleWebhook({}, { transactionReference: 'ARCI_1', status: 'ACCEPTED' });
    const endsAt = subscription.endsAt;
    audit.log.mockClear();

    await service.handleWebhook({}, { transactionReference: 'ARCI_1', status: 'REFUSED' });
    await service.handleWebhook({}, { transactionReference: 'ARCI_1', status: 'ACCEPTED' });

    expect(payment.status).toBe('success');
    expect(subscription.status).toBe('active');
    expect(subscription.endsAt).toBe(endsAt);
    expect(audit.log).not.toHaveBeenCalled();
  });

  it('refuse un paiement dont le montant encaissé n\'est pas le montant attendu', async () => {
    const { service, payment, subscription } = build();
    await service.handleWebhook({}, { transactionReference: 'ARCI_1', status: 'ACCEPTED', amountCfa: '100' });
    expect(payment.status).toBe('failed');
    expect(subscription.status).toBe('cancelled');
  });

  it('annule la souscription quand le paiement est refusé', async () => {
    const { service, payment, subscription } = build();
    await service.handleWebhook({}, { transactionReference: 'ARCI_1', status: 'REFUSED' });
    expect(payment.status).toBe('failed');
    expect(subscription.status).toBe('cancelled');
  });

  it('montre l\'état du paiement à son propriétaire', async () => {
    const { service } = build();
    const res = await service.getPaymentStatus('ARCI_1', { id: 'owner-1' });
    expect(res).toMatchObject({ transactionReference: 'ARCI_1', status: 'pending', amountCfa: 25000, kind: 'subscription', label: 'Pro Argent — 1 mois' });
  });

  it('montre aussi le paiement aux membres de l\'agence concernée', async () => {
    const { service, subscription } = build();
    subscription.userId = 'manager-1';
    subscription.organizationId = 'org-1';
    await expect(service.getPaymentStatus('ARCI_1', { id: 'membre-2', organizationId: 'org-1' })).resolves.toMatchObject({ status: 'pending' });
  });

  it('répond « introuvable » à quelqu\'un d\'autre, comme pour une référence inexistante', async () => {
    const { service } = build();
    await expect(service.getPaymentStatus('ARCI_1', { id: 'intrus' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.getPaymentStatus('ARCI_1', { id: 'intrus', organizationId: 'org-9' })).rejects.toBeInstanceOf(NotFoundException);
  });
});
