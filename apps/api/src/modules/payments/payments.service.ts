import { Injectable, Logger, ForbiddenException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Payment, Subscription, User, Organization, Notification, PropertyBoost } from '../../database/entities';
import {
  CreateSubscriptionDto,
  SubscriptionPlan,
  SubscriptionStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
  AgencyRole,
  BoostStatus,
  BOOST_PRICING,
} from '@alerte-residence/shared';
import { CinetPayGateway } from './gateways/cinetpay.gateway';
import { MockGateway } from './gateways/mock.gateway';
import { PaymentGateway, VerifyWebhookResult } from './payment-gateway.interface';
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

  /**
   * La passerelle simulée valide tout paiement sans encaissement : en production elle n'est
   * utilisable qu'avec un consentement explicite (démo), jamais par simple oubli de configuration.
   */
  private isMockGatewayBlocked(): boolean {
    return (
      this.gateway === this.mockGateway &&
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_MOCK_PAYMENTS_IN_PROD !== 'true'
    );
  }

  /** Page du site qui affiche le résultat d'un paiement. */
  webReturnUrl(transactionReference: string, type?: string): string {
    const base = process.env.PAYMENT_RETURN_URL || 'http://localhost:3000/abonnement/retour';
    const params = new URLSearchParams({ ref: transactionReference });
    if (type) params.set('type', type);
    return `${base}${base.includes('?') ? '&' : '?'}${params.toString()}`;
  }

  /**
   * Adresse de retour remise à la passerelle. Le guichet réel peut renvoyer le client en POST,
   * ce qu'une page du site ne sait pas recevoir : il repasse donc par l'API, qui le redirige.
   * Le simulateur, lui, ouvre directement la page du site.
   */
  private buildReturnUrl(transactionReference: string, type?: string): string {
    if (this.gateway === this.mockGateway) return this.webReturnUrl(transactionReference, type);
    const apiBase = (process.env.API_BASE_URL || 'http://localhost:3001').replace(/\/$/, '');
    const params = new URLSearchParams({ ref: transactionReference });
    if (type) params.set('type', type);
    return `${apiBase}/payments/return?${params.toString()}`;
  }

  /** À appeler avant de créer toute entité en attente de paiement. */
  assertPaymentsAvailable() {
    if (this.isMockGatewayBlocked()) {
      throw new ServiceUnavailableException('Le paiement en ligne n\'est pas encore disponible. Réessayez ultérieurement.');
    }
  }

  async createSubscriptionCheckout(dto: CreateSubscriptionDto, user: any) {
    this.assertPaymentsAvailable();
    if (user.role === UserRole.AGENCY_STAFF && user.agencyRole === AgencyRole.STAFF) {
      throw new ForbiddenException('Seul le Manager de l\'agence peut gérer la facturation et l\'abonnement.');
    }

    const subRepo = this.dataSource.getRepository(Subscription);
    const payRepo = this.dataSource.getRepository(Payment);
    const orgRepo = this.dataSource.getRepository(Organization);

    const amountCfa = this.calculatePlanPriceCfa(dto.plan, dto.months || 1);
    const transactionRef = `ARCI_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    let organizationId = user.organizationId || null;
    if (!organizationId && dto.agencyName) {
      const org = await orgRepo.save(
        orgRepo.create({
          name: dto.agencyName,
          sector: 'Agence Immobilière & Conciergerie',
          type: 'agency',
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

    const returnUrl = this.buildReturnUrl(transactionRef);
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

  async createBoostCheckout(boost: PropertyBoost, propertyTitle: string, paymentMethod: PaymentMethod, phoneNumber: string | undefined, user: any) {
    this.assertPaymentsAvailable();
    const payRepo = this.dataSource.getRepository(Payment);
    const transactionRef = `ARCI_BST_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    await payRepo.save(
      payRepo.create({
        boostId: boost.id,
        amountCfa: boost.amountCfa,
        paymentMethod,
        status: PaymentStatus.PENDING,
        transactionReference: transactionRef,
        phoneNumber: phoneNumber || user.phone,
      }),
    );

    const returnUrl = this.buildReturnUrl(transactionRef, 'boost');
    const notifyUrl = process.env.PAYMENT_NOTIFY_URL || 'http://localhost:3001/payments/webhook/cinetpay';

    const session = await this.gateway.initiatePayment({
      transactionReference: transactionRef,
      amountCfa: boost.amountCfa,
      description: `Mise en avant "${propertyTitle}" — ${BOOST_PRICING[boost.tier].label} (${boost.durationDays} jours)`,
      customerName: user.fullName,
      customerEmail: user.email,
      customerPhone: phoneNumber || user.phone,
      paymentMethod,
      returnUrl,
      notifyUrl,
      metadata: { boostId: boost.id, userId: user.id },
    });

    return {
      boostId: boost.id,
      transactionReference: transactionRef,
      amountCfa: boost.amountCfa,
      paymentUrl: session.paymentUrl,
    };
  }

  async handleWebhook(headers: Record<string, any>, body: Record<string, any>) {
    const payRepo = this.dataSource.getRepository(Payment);

    if (this.isMockGatewayBlocked()) {
      this.logger.warn('Webhook refusé : passerelle simulée interdite en production.');
      return { status: 'rejected' };
    }

    const verification = await this.gateway.verifyWebhook(headers, body);
    if (!verification.isValid) {
      this.logger.warn(`Invalid payment webhook verification for ref ${verification.transactionReference}`);
      return { status: 'rejected' };
    }

    const payment = await payRepo.findOne({
      where: { transactionReference: verification.transactionReference },
      relations: ['subscription', 'boost'],
    });

    if (!payment) {
      this.logger.error(`Payment not found for webhook reference ${verification.transactionReference}`);
      return { status: 'not_found' };
    }

    return this.applyVerification(payment, verification, body);
  }

  /**
   * Applique à un paiement le verdict de la passerelle (notification ou interrogation directe).
   * Rejouable sans risque : un paiement déjà validé n'est jamais retraité ni rétrogradé.
   */
  private async applyVerification(payment: Payment, verification: VerifyWebhookResult, rawBody?: Record<string, any>) {
    const payRepo = this.dataSource.getRepository(Payment);
    const subRepo = this.dataSource.getRepository(Subscription);
    const boostRepo = this.dataSource.getRepository(PropertyBoost);
    const userRepo = this.dataSource.getRepository(User);
    const orgRepo = this.dataSource.getRepository(Organization);
    const notifRepo = this.dataSource.getRepository(Notification);

    if (payment.status === PaymentStatus.SUCCESS) {
      return { status: 'processed', paymentStatus: payment.status };
    }

    let status = verification.status;
    let errorMessage = verification.errorMessage || null;

    // Un paiement n'est validé que si le montant encaissé est bien celui attendu
    if (
      status === PaymentStatus.SUCCESS &&
      verification.amountCfa !== undefined &&
      !payment.bookingId &&
      verification.amountCfa !== payment.amountCfa
    ) {
      this.logger.error(
        `Montant inattendu pour ${payment.transactionReference} : reçu ${verification.amountCfa}, attendu ${payment.amountCfa}.`,
      );
      status = PaymentStatus.FAILED;
      errorMessage = 'Le montant encaissé ne correspond pas au montant attendu.';
    }

    // Toujours en attente côté passerelle : rien ne change
    if (status === PaymentStatus.PENDING) {
      return { status: 'processed', paymentStatus: payment.status };
    }

    payment.status = status;
    payment.gatewayReference = verification.gatewayReference || payment.gatewayReference;
    payment.errorMessage = errorMessage;
    payment.rawGatewayResponse = verification.rawPayload || rawBody || payment.rawGatewayResponse;
    await payRepo.save(payment);

    // Le séjour ne se paie plus en ligne (il se règle entre le voyageur et l'hôte) : un ancien
    // paiement de séjour encore en circulation est enregistré, mais ne modifie aucune réservation.
    if (payment.bookingId) {
      this.logger.warn(`Paiement de séjour hérité ${payment.transactionReference} reçu : aucune réservation modifiée.`);
      return { status: 'processed', paymentStatus: payment.status };
    }

    if (payment.boostId) {
      const boost = payment.boost;
      if (!boost) return { status: 'ok' };

      if (status === PaymentStatus.SUCCESS) {
        const now = new Date();
        boost.status = BoostStatus.ACTIVE;
        boost.startsAt = now;
        boost.endsAt = new Date(now.getTime() + boost.durationDays * 24 * 3600 * 1000);
        await boostRepo.save(boost);

        await this.auditService.log({
          action: 'BOOST_PAYMENT_SUCCESS',
          entityName: 'PropertyBoost',
          entityId: boost.id,
          details: { amountCfa: payment.amountCfa, transactionReference: payment.transactionReference },
        });
      }

      return { status: 'processed', paymentStatus: payment.status };
    }

    const subscription = payment.subscription;
    if (!subscription) return { status: 'ok' };

    if (status === PaymentStatus.SUCCESS) {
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
          user.subscriptionPlan = subscription.plan;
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
    } else {
      subscription.status = SubscriptionStatus.CANCELLED;
      await subRepo.save(subscription);

      await this.auditService.log({
        action: 'PAYMENT_FAILED',
        entityName: 'Payment',
        entityId: payment.id,
        userId: subscription.userId,
        details: {
          errorMessage,
          transactionReference: payment.transactionReference,
        },
      });
    }

    return { status: 'processed', paymentStatus: payment.status };
  }

  /** Vrai si ce paiement appartient à l'utilisateur (ou à son agence). */
  private ownsPayment(payment: Payment, user: any): boolean {
    const sameOrg = (orgId?: string | null) => Boolean(orgId && user.organizationId && orgId === user.organizationId);
    if (payment.subscription) {
      return payment.subscription.userId === user.id || sameOrg(payment.subscription.organizationId);
    }
    const property = payment.boost?.property;
    if (property) {
      return property.ownerId === user.id || sameOrg(property.organizationId);
    }
    return false;
  }

  private describePayment(payment: Payment) {
    const subscription = payment.subscription;
    const boost = payment.boost;
    return {
      transactionReference: payment.transactionReference,
      status: payment.status,
      amountCfa: payment.amountCfa,
      paymentMethod: payment.paymentMethod,
      kind: subscription ? ('subscription' as const) : boost ? ('boost' as const) : ('other' as const),
      label: subscription
        ? `${this.getPlanLabel(subscription.plan)} — ${subscription.durationMonths} mois`
        : boost
          ? `Mise en avant — ${BOOST_PRICING[boost.tier]?.label || boost.tier}${boost.property?.title ? ` · ${boost.property.title}` : ''}`
          : 'Paiement',
      plan: subscription?.plan ?? null,
      validUntil: subscription?.endsAt ?? boost?.endsAt ?? null,
      errorMessage: payment.status === PaymentStatus.FAILED ? payment.errorMessage || null : null,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }

  /**
   * État d'un paiement, pour la page de retour. La notification de la passerelle fait foi ; si elle
   * tarde, la passerelle est interrogée directement pour ne pas laisser le client dans l'attente.
   */
  async getPaymentStatus(transactionReference: string, user: any) {
    const payRepo = this.dataSource.getRepository(Payment);
    const payment = await payRepo.findOne({
      where: { transactionReference },
      relations: ['subscription', 'boost', 'boost.property'],
    });

    // Même réponse pour « inconnu » et « pas à vous » : on ne confirme pas l'existence d'une référence
    if (!payment || !this.ownsPayment(payment, user)) {
      throw new NotFoundException('Paiement introuvable.');
    }

    const ageMs = Date.now() - new Date(payment.createdAt).getTime();
    if (payment.status === PaymentStatus.PENDING && this.gateway.checkTransaction && ageMs > 10_000 && !this.isMockGatewayBlocked()) {
      try {
        const verification = await this.gateway.checkTransaction(transactionReference);
        if (verification?.isValid) await this.applyVerification(payment, verification);
      } catch (err: any) {
        this.logger.warn(`Interrogation de la passerelle impossible pour ${transactionReference} : ${err.message}`);
      }
    }

    return this.describePayment(payment);
  }

  /** Historique des paiements de l'utilisateur (abonnements et mises en avant), du plus récent au plus ancien. */
  async listMyPayments(user: any) {
    const query = this.dataSource
      .getRepository(Payment)
      .createQueryBuilder('pay')
      .leftJoinAndSelect('pay.subscription', 'sub')
      .leftJoinAndSelect('pay.boost', 'boost')
      .leftJoinAndSelect('boost.property', 'prop')
      .where('pay.bookingId IS NULL');

    if (user.organizationId) {
      query.andWhere('(sub.userId = :uid OR sub.organizationId = :oid OR prop.ownerId = :uid OR prop.organizationId = :oid)', {
        uid: user.id,
        oid: user.organizationId,
      });
    } else {
      query.andWhere('(sub.userId = :uid OR prop.ownerId = :uid)', { uid: user.id });
    }

    const payments = await query.orderBy('pay.createdAt', 'DESC').take(30).getMany();
    return payments.map((payment) => this.describePayment(payment));
  }

  async simulateMockPayment(transactionReference: string, success: boolean) {
    if (this.gateway !== this.mockGateway || this.isMockGatewayBlocked()) {
      throw new ForbiddenException('Le simulateur de paiement est désactivé.');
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
    let monthlyPrice = 10000;
    switch (plan) {
      case SubscriptionPlan.PRO_BASIC_2:
        monthlyPrice = 10000; // 5 annonces
        break;
      case SubscriptionPlan.PRO_ARGENT:
        monthlyPrice = 25000; // 15 annonces, chat intégré, équipe
        break;
      case SubscriptionPlan.PRO_GOLDEN:
        monthlyPrice = 45000; // 30 annonces, rapport de suivi automatisé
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
      case SubscriptionPlan.PRO_BASIC_2:
        return 'Offre Pro';
      case SubscriptionPlan.PRO_ARGENT:
        return 'Pro Argent';
      case SubscriptionPlan.PRO_GOLDEN:
        return 'Pro Golden';
      default:
        return plan;
    }
  }
}
