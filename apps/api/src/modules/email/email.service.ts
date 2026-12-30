import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

/**
 * Envoi d'e-mails avec pilote configurable, sur le même principe que PAYMENT_DRIVER (mock/cinetpay) :
 * - NOTIFICATION_EMAIL_DRIVER=console (défaut) : journalise l'e-mail, ne l'envoie pas réellement.
 * - NOTIFICATION_EMAIL_DRIVER=smtp : envoi réel via nodemailer, nécessite SMTP_HOST/PORT/USER/PASS/FROM.
 * Aucun envoi n'est simulé silencieusement comme "réussi" : le mode console l'indique clairement dans les logs.
 */
@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: any = null;
  private readonly driver: string;
  private readonly fromAddress: string;

  constructor() {
    this.driver = process.env.NOTIFICATION_EMAIL_DRIVER || 'console';
    this.fromAddress = process.env.SMTP_FROM || 'no-reply@alerte-residence.ci';
  }

  async onModuleInit() {
    if (this.driver !== 'smtp') return;

    const missing = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'].filter((k) => !process.env[k]);
    if (missing.length > 0) {
      this.logger.error(
        `NOTIFICATION_EMAIL_DRIVER=smtp mais variable(s) manquante(s) : ${missing.join(', ')}. Repli sur le mode console.`,
      );
      return;
    }

    try {
      // Import dynamique : nodemailer n'est utile qu'en mode smtp, évite de le charger inutilement.
      const nodemailer = await import('nodemailer');
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT!, 10),
        secure: process.env.SMTP_PORT === '465',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      this.logger.log('EmailService initialisé en mode SMTP.');
    } catch (err: any) {
      this.logger.error(`Échec d'initialisation SMTP, repli sur le mode console : ${err.message}`);
      this.transporter = null;
    }
  }

  async send(message: EmailMessage): Promise<void> {
    if (this.driver === 'smtp' && this.transporter) {
      try {
        await this.transporter.sendMail({ from: this.fromAddress, ...message });
        this.logger.log(`E-mail envoyé à ${message.to} : "${message.subject}"`);
        return;
      } catch (err: any) {
        this.logger.error(`Échec d'envoi SMTP à ${message.to} : ${err.message}`);
        // On continue sur le journal ci-dessous plutôt que d'échouer l'action métier appelante.
      }
    }

    this.logger.log(
      `[E-MAIL NON ENVOYÉ — mode ${this.driver === 'smtp' ? 'smtp indisponible' : 'console'}] À: ${message.to} | Objet: ${message.subject}\n${message.text}`,
    );
  }

  async sendPropertyPublishedEmail(ownerEmail: string, ownerName: string, propertyTitle: string): Promise<void> {
    await this.send({
      to: ownerEmail,
      subject: 'Votre annonce est publiée — Alerte Résidence CI',
      text: `Bonjour ${ownerName},\n\nVotre annonce "${propertyTitle}" est maintenant publiée et visible par les voyageurs sur Alerte Résidence CI.\n\nMerci de votre confiance.\nL'équipe Alerte Résidence CI`,
    });
  }

  /** Prévient l'hôte d'une nouvelle demande, avec les coordonnées du voyageur pour le contacter. */
  async sendBookingRequestEmail(
    hostEmail: string,
    hostName: string,
    propertyTitle: string,
    booking: { checkInDate: string; checkOutDate: string; guestsCount: number; totalAmountCfa: number },
    guest: { fullName: string; phone?: string | null; email?: string | null },
  ): Promise<void> {
    await this.send({
      to: hostEmail,
      subject: `Nouvelle demande de réservation — ${propertyTitle}`,
      text:
        `Bonjour ${hostName},\n\n` +
        `${guest.fullName} souhaite réserver "${propertyTitle}" du ${booking.checkInDate} au ${booking.checkOutDate} ` +
        `pour ${booking.guestsCount} voyageur(s). Montant indicatif : ${booking.totalAmountCfa} FCFA, à régler directement entre vous.\n\n` +
        `Coordonnées du voyageur :\n- Téléphone : ${guest.phone || 'non renseigné'}\n- E-mail : ${guest.email || 'non renseigné'}\n\n` +
        `Acceptez ou refusez la demande depuis votre espace « Mes annonces ».\n\nL'équipe Alerte Résidence CI`,
    });
  }

  /** Informe le voyageur de la réponse de l'hôte ; en cas d'accord, rappelle comment le joindre. */
  async sendBookingDecisionEmail(
    guestEmail: string,
    guestName: string,
    propertyTitle: string,
    booking: { checkInDate: string; checkOutDate: string },
    accepted: boolean,
    host: { name: string; phone?: string | null; email?: string | null } | null,
  ): Promise<void> {
    const dates = `du ${booking.checkInDate} au ${booking.checkOutDate}`;
    const body = accepted
      ? `Bonne nouvelle : votre demande pour "${propertyTitle}" ${dates} a été acceptée.\n\n` +
        `Contactez l'hôte pour organiser votre arrivée et le règlement du séjour, qui se fait directement avec lui :\n` +
        `- ${host?.name || 'Hôte'}\n- Téléphone : ${host?.phone || 'non renseigné'}\n- E-mail : ${host?.email || 'non renseigné'}`
      : `Votre demande pour "${propertyTitle}" ${dates} n'a pas été acceptée par l'hôte. D'autres résidences sont disponibles sur Alerte Résidence CI.`;

    await this.send({
      to: guestEmail,
      subject: accepted ? `Demande acceptée — ${propertyTitle}` : `Demande non retenue — ${propertyTitle}`,
      text: `Bonjour ${guestName},\n\n${body}\n\nL'équipe Alerte Résidence CI`,
    });
  }
}
