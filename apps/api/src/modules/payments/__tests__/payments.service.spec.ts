import { describe, it, expect, vi, afterEach } from 'vitest';
import { ForbiddenException, ServiceUnavailableException } from '@nestjs/common';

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
import { CinetPayGateway } from '../gateways/cinetpay.gateway';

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
