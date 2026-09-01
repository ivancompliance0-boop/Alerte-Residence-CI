import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Payment, Subscription, User, Organization, Notification } from '../../database/entities';
import {
  CreateSubscriptionDto,
  SubscriptionPlan,
  SubscriptionStatus,
  PaymentMethod,
  PaymentStatus,
} from '@alerte-residence/shared';
import { CinetPayGateway } from './gateways/cinetpay.gateway';
import { MockGateway } from './gateways/mock.gateway';
import { PaymentGateway } from './payment-gateway.interface';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private gateway: PaymentGateway;

  constructor(
    private dataSource: DataSource,
    private cinetpayGateway: CinetPayGateway,
    private mockGateway: MockGateway,
    private auditService: AuditService,
  ) {
    const driver = process.env.PAYMENT_DRIVER || 'mock';
    this.gateway = driver === 'cinetpay' ? this.cinetpayGateway : this.mockGateway;
  }

  async createSubscriptionCheckout(dto: CreateSubscriptionDto, user: any) {
    const subRepo = this.dataSource.getRepository(Subscription);
    const payRepo = this.dataSource.getRepository(Payment);
    const orgRepo = this.dataSource.getRepository(Organization);

    const amountCfa = this.calculatePlanPriceCfa(dto.plan, dto.months || 1);
    const transactionRef = `ARCI_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    let organizationId = user.organizationId || null;
    if (!organizationId && dto.organizationName) {
      const org = await orgRepo.save(
        orgRepo.create({
          name: dto.organizationName,
          sector: 'Gestion Immobilière',
          type: 'syndic',
          contactEmail: user.email,
          subscriptionPlan: dto.plan,
        }),
      );
      organizationId = org.id;
    }

    // Créer la souscription en statut PENDING
    const subscription = await subRepo.save(
      subRepo.create({
        userId: user.id,
        organizationId,
        plan: dto.plan,
        status: SubscriptionStatus.PENDING,
        amountCfa,
        durationMonths: dto.months || 1,
      }),
    );

    // Créer le paiement initial en statut PENDING
    const payment = await payRepo.save(
      payRepo.create({
        subscriptionId: subscription.id,
        amountCfa,
        paymentMethod: dto.paymentMethod,
        status: PaymentStatus.PENDING,
        transactionReference: transactionRef,
        phoneNumber: dto.phoneNumber || user.phone,
      }),
    );

    const returnUrl = process.env.PAYMENT_RETURN_URL || 'http://localhost:3000/abonnement/retour';
    const notifyUrl = process.env.PAYMENT_NOTIFY_URL || 'http://localhost:3001/payments/webhook/cinetpay';

    const session = await this.gateway.initiatePayment({
      transactionReference: transactionRef,
      amountCfa,
      description: `Abonnement Alerte Résidence CI — ${this.getPlanLabel(dto.plan)} (${dto.months || 1} mois)`,
      customerName: user.fullName,
      customerEmail: user.email,
      customerPhone: dto.phoneNumber || user.phone,
      paymentMethod: dto.paymentMethod,
      returnUrl,
      notifyUrl,
      metadata: {
        subscriptionId: subscription.id,
        userId: user.id,
        plan: dto.plan,
      },
    });

    return {
      subscriptionId: subscription.id,
      transactionReference: transactionRef,
      amountCfa,
      paymentUrl: session.paymentUrl,
    };
  }

  async handleWebhook(headers: Record<string, any>, body: Record<string, any>) {
    const payRepo = this.dataSource.getRepository(Payment);
    const subRepo = this.dataSource.getRepository(Subscription);
    const userRepo = this.dataSource.getRepository(User);
    const orgRepo = this.dataSource.getRepository(Organization);
    const notifRepo = this.dataSource.getRepository(Notification);

    const verification = await this.gateway.verifyWebhook(headers, body);
    if (!verification.isValid) {
      this.logger.warn(`Invalid payment webhook verification for ref ${verification.transactionReference}`);
      return { status: 'rejected' };
    }

    const payment = await payRepo.findOne({
      where: { transactionReference: verification.transactionReference },
      relations: ['subscription'],
    });

    if (!payment) {
      this.logger.error(`Payment not found for webhook reference ${verification.transactionReference}`);
      return { status: 'not_found' };
    }

    // Mettre à jour le paiement
    payment.status = verification.status;
    payment.gatewayReference = verification.gatewayReference || payment.gatewayReference;
    payment.errorMessage = verification.errorMessage || null;
    payment.rawGatewayResponse = verification.rawPayload || body;
    await payRepo.save(payment);

    const subscription = payment.subscription;
    if (!subscription) return { status: 'ok' };

    if (verification.status === PaymentStatus.SUCCESS) {
      const now = new Date();
      const endsAt = new Date(now.getTime() + subscription.durationMonths * 30 * 24 * 3600 * 1000);

      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.startsAt = now;
      subscription.endsAt = endsAt;
      await subRepo.save(subscription);

      // Mettre à jour l'utilisateur ou l'organisation
      if (subscription.userId) {
        const user = await userRepo.findOne({ where: { id: subscription.userId } });
        if (user) {
          user.premiumUntil = endsAt;
          await userRepo.save(user);

          // Notification in-app
          await notifRepo.save(
            notifRepo.create({
              userId: user.id,
              title: 'Abonnement activé avec succès !',
              content: `Votre formule "${this.getPlanLabel(subscription.plan)}" est désormais active jusqu'au ${endsAt.toLocaleDateString('fr-FR')}.`,
              type: 'success',
              link: '/abonnement',
            }),
          );
        }
      }

      if (subscription.organizationId) {
        const org = await orgRepo.findOne({ where: { id: subscription.organizationId } });
        if (org) {
          org.entitledUntil = endsAt;
          org.subscriptionPlan = subscription.plan;
          await orgRepo.save(org);
        }
      }

      await this.auditService.log({
        action: 'PAYMENT_SUCCESS',
        entityName: 'Payment',
        entityId: payment.id,
        userId: subscription.userId,
        details: {
          amountCfa: payment.amountCfa,
          plan: subscription.plan,
          transactionReference: payment.transactionReference,
        },
      });
    } else if (verification.status === PaymentStatus.FAILED) {
      subscription.status = SubscriptionStatus.CANCELLED;
      await subRepo.save(subscription);

      await this.auditService.log({
        action: 'PAYMENT_FAILED',
        entityName: 'Payment',
        entityId: payment.id,
        userId: subscription.userId,
        details: {
          errorMessage: verification.errorMessage,
          transactionReference: payment.transactionReference,
        },
      });
    }

    return { status: 'processed', paymentStatus: payment.status };
  }

  async simulateMockPayment(transactionReference: string, success: boolean) {
    if (process.env.ALLOW_MOCK_PAYMENTS !== 'true' && process.env.PAYMENT_DRIVER !== 'mock') {
      throw new BadRequestException('Le simulateur de paiement est désactivé en production.');
    }

    return this.handleWebhook(
      {},
      {
        transactionReference,
        cpm_trans_id: transactionReference,
        status: success ? 'ACCEPTED' : 'REFUSED',
        cpm_trans_status: success ? 'ACCEPTED' : 'REFUSED',
      },
    );
  }

  private calculatePlanPriceCfa(plan: SubscriptionPlan, months: number): number {
    let monthlyPrice = 2000; // Citoyen Premium : 2 000 FCFA / mois
    switch (plan) {
      case SubscriptionPlan.CITIZEN_PREMIUM:
        monthlyPrice = 2000;
        break;
      case SubscriptionPlan.SYNDIC_RESIDENCE:
        monthlyPrice = 25000; // 25 000 FCFA / mois pour une résidence/syndic
        break;
      case SubscriptionPlan.ORGANIZATION_PRO:
        monthlyPrice = 65000; // 65 000 FCFA / mois pour entreprise
        break;
      case SubscriptionPlan.COLLECTIVITY_INSTITUTION:
        monthlyPrice = 150000; // 150 000 FCFA / mois pour mairie/collectivité
        break;
    }

    // Remise 10% si >= 6 mois, 20% si 12 mois
    let total = monthlyPrice * months;
    if (months >= 12) {
      total = Math.round(total * 0.8);
    } else if (months >= 6) {
      total = Math.round(total * 0.9);
    }
    return total;
  }

  private getPlanLabel(plan: SubscriptionPlan): string {
    switch (plan) {
      case SubscriptionPlan.CITIZEN_PREMIUM:
        return 'Citoyen Premium';
      case SubscriptionPlan.SYNDIC_RESIDENCE:
        return 'Syndic & Résidence';
      case SubscriptionPlan.ORGANIZATION_PRO:
        return 'Organisation & Entreprise Pro';
      case SubscriptionPlan.COLLECTIVITY_INSTITUTION:
        return 'Mairie & Institution';
      default:
        return plan;
    }
  }
}
