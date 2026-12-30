import { z } from 'zod';
import { UserRole, PropertyType, BookingStatus, SubscriptionPlan, PaymentMethod, BoostTier, RatingStatus } from './enums';
import { CI_BOUNDS } from './geo';

export const LocationSchema = z.object({
  latitude: z.number().min(CI_BOUNDS.minLat, 'Latitude hors Côte d\'Ivoire').max(CI_BOUNDS.maxLat, 'Latitude hors Côte d\'Ivoire'),
  longitude: z.number().min(CI_BOUNDS.minLng, 'Longitude hors Côte d\'Ivoire').max(CI_BOUNDS.maxLng, 'Longitude hors Côte d\'Ivoire'),
  accuracy: z.number().optional(),
  address: z.string().optional(),
  commune: z.string().optional(),
  neighborhood: z.string().optional(),
});

export const PhotoInputSchema = z.object({
  url: z.string().url('URL invalide'),
  filename: z.string().min(1, 'Nom de fichier requis'),
  mimeType: z.string(),
  sizeBytes: z.number().max(20 * 1024 * 1024, 'La taille maximale autorisée est de 20 Mo'),
});

// Création / mise à jour d'une annonce (Propriétaire / Agence)
export const CreatePropertySchema = z.object({
  title: z.string().min(3, 'Le titre doit comporter au moins 3 caractères').max(150, 'Le titre ne doit pas dépasser 150 caractères'),
  description: z.string().min(10, 'La description doit comporter au moins 10 caractères').max(2000, 'La description ne doit pas dépasser 2000 caractères'),
  type: z.nativeEnum(PropertyType),
  location: LocationSchema,
  addressDetails: z.string().max(255).optional(),
  commune: z.string().min(2, 'La commune est requise'),
  bedrooms: z.number().int().min(0).max(20).default(1),
  bathrooms: z.number().int().min(0).max(20).default(1),
  maxGuests: z.number().int().min(1).max(50).default(2),
  amenities: z.array(z.string()).default([]),
  pricePerNightCfa: z.number().int().min(1000, 'Le prix minimum est de 1 000 FCFA / nuit'),
  cleaningFeeCfa: z.number().int().min(0).default(0),
  minStayNights: z.number().int().min(1).max(365).default(1),
});

export type CreatePropertyDto = z.infer<typeof CreatePropertySchema>;

export const UpdatePropertySchema = CreatePropertySchema.partial();

export type UpdatePropertyDto = z.infer<typeof UpdatePropertySchema>;

// Déclaration de bonne foi requise avant publication d'une annonce
export const PublishPropertySchema = z.object({
  declarationAccepted: z.literal(true, {
    errorMap: () => ({ message: 'Vous devez accepter la déclaration avant de publier votre annonce.' }),
  }),
});

export type PublishPropertyDto = z.infer<typeof PublishPropertySchema>;

export const SearchPropertiesQuerySchema = z.object({
  city: z.string().optional(),
  commune: z.string().optional(),
  checkIn: z.string().date().optional(),
  checkOut: z.string().date().optional(),
  guests: z.coerce.number().int().min(1).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  type: z.nativeEnum(PropertyType).optional(),
  bbox: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).refine((q) => !q.checkIn || !q.checkOut || q.checkOut > q.checkIn, {
  message: "La date de départ doit être postérieure à la date d'arrivée",
  path: ['checkOut'],
});

export type SearchPropertiesQueryDto = z.infer<typeof SearchPropertiesQuerySchema>;

// Demande de réservation (Voyageur). Aucun paiement en ligne : le séjour se règle avec l'hôte.
export const CreateBookingSchema = z.object({
  clientId: z.string().uuid('Identifiant client UUID v4 invalide').optional(),
  propertyId: z.string().uuid('Identifiant de bien invalide'),
  checkInDate: z.string().date('Date d\'arrivée invalide'),
  checkOutDate: z.string().date('Date de départ invalide'),
  guestsCount: z.number().int().min(1).max(50),
  // Numéro auquel l'hôte peut joindre le voyageur pour cette demande.
  phoneNumber: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de téléphone ivoirien invalide (ex: 0701020304 ou +2250701020304)').optional(),
}).refine((data) => Date.parse(data.checkOutDate) > Date.parse(data.checkInDate), {
  message: 'La date de départ doit être postérieure à la date d\'arrivée',
  path: ['checkOutDate'],
});

export type CreateBookingDto = z.infer<typeof CreateBookingSchema>;

export const UpdateBookingStatusSchema = z.object({
  status: z.nativeEnum(BookingStatus),
  cancellationReason: z.string().max(500).optional(),
});

export type UpdateBookingStatusDto = z.infer<typeof UpdateBookingStatusSchema>;

// Authentification
// Le rôle admin n'est jamais attribuable par l'inscription publique (seed ou script uniquement).
export const SELF_REGISTRABLE_ROLES = [UserRole.TRAVELER, UserRole.OWNER, UserRole.AGENCY_STAFF] as const;

export const RegisterSchema = z
  .object({
    email: z.string().email('Adresse email invalide'),
    password: z.string().min(8, 'Le mot de passe doit comporter au moins 8 caractères'),
    fullName: z.string().min(2, 'Le nom complet est requis'),
    phone: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de téléphone ivoirien invalide (ex: 0701020304 ou +2250701020304)').optional(),
    role: z
      .enum(SELF_REGISTRABLE_ROLES, { errorMap: () => ({ message: 'Rôle non autorisé à l\'inscription.' }) })
      .default(UserRole.TRAVELER),
    commune: z.string().optional(),
    agencyName: z.string().optional(),
    agencyLicenseNumber: z.string().optional(),
  })
  .refine((data) => data.role !== UserRole.AGENCY_STAFF || !!data.agencyLicenseNumber?.trim(), {
    message: 'Le numéro d\'agrément du Ministère de la Construction et de l\'Urbanisme est requis pour un compte agence.',
    path: ['agencyLicenseNumber'],
  })
  .refine((data) => data.role !== UserRole.AGENCY_STAFF || !!data.agencyName?.trim(), {
    message: 'Le nom de l\'agence est requis pour un compte agence.',
    path: ['agencyName'],
  });

export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().email('Adresse email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});

export type LoginDto = z.infer<typeof LoginSchema>;

export const ForgotPasswordSchema = z.object({
  email: z.string().email('Adresse email invalide'),
});

export type ForgotPasswordDto = z.infer<typeof ForgotPasswordSchema>;

export const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Jeton de réinitialisation requis'),
  newPassword: z.string().min(8, 'Le nouveau mot de passe doit comporter au moins 8 caractères'),
});

export type ResetPasswordDto = z.infer<typeof ResetPasswordSchema>;

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Mot de passe actuel requis'),
  newPassword: z.string().min(8, 'Le nouveau mot de passe doit comporter au moins 8 caractères'),
});

export type ChangePasswordDto = z.infer<typeof ChangePasswordSchema>;

// Souscription & Paiement (Abonnement SaaS Propriétaire/Agence)
export const CreateSubscriptionSchema = z.object({
  plan: z.nativeEnum(SubscriptionPlan),
  paymentMethod: z.nativeEnum(PaymentMethod),
  phoneNumber: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de paiement requis').optional(),
  agencyName: z.string().optional(),
  months: z.number().int().min(1).max(24).default(1),
});

export type CreateSubscriptionDto = z.infer<typeof CreateSubscriptionSchema>;

// Webhook de notification de paiement
export const PaymentWebhookSchema = z.object({
  cpm_trans_id: z.string().optional(),
  cpm_custom: z.string().optional(),
  cpm_site_id: z.string().optional(),
  cpm_amount: z.string().or(z.number()).optional(),
  cpm_currency: z.string().optional(),
  cpm_trans_status: z.string().optional(),
  cpm_payid: z.string().optional(),
  payment_method: z.string().optional(),
  cel_phone_num: z.string().optional(),
  cpm_error_message: z.string().optional(),
});

export type PaymentWebhookDto = z.infer<typeof PaymentWebhookSchema>;

// Formulaire "Nous contacter"
export const ContactMessageSchema = z.object({
  name: z.string().min(2, 'Le nom est requis').max(150),
  email: z.string().email('Adresse email invalide'),
  subject: z.string().min(3, 'L\'objet est requis').max(200),
  message: z.string().min(10, 'Le message doit comporter au moins 10 caractères').max(4000),
});

export type ContactMessageDto = z.infer<typeof ContactMessageSchema>;

// Messagerie de réservation (chat intégré)
export const SendChatMessageSchema = z.object({
  body: z.string().min(1, 'Le message ne peut pas être vide').max(2000),
});

export type SendChatMessageDto = z.infer<typeof SendChatMessageSchema>;

// Ajout d'un membre d'équipe agence
export const CreateAgencyMemberSchema = z.object({
  email: z.string().email('Adresse email invalide'),
  fullName: z.string().min(2, 'Le nom complet est requis'),
  phone: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de téléphone ivoirien invalide').optional(),
});

export type CreateAgencyMemberDto = z.infer<typeof CreateAgencyMemberSchema>;

// Mise en avant payante d'une annonce (boost)
export const CreateBoostSchema = z.object({
  propertyId: z.string().uuid('Identifiant de bien invalide'),
  tier: z.nativeEnum(BoostTier),
  paymentMethod: z.nativeEnum(PaymentMethod),
  phoneNumber: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de paiement requis').optional(),
});

export type CreateBoostDto = z.infer<typeof CreateBoostSchema>;

// Note de satisfaction voyageur -> propriétaire (liée à une réservation terminée)
export const CreateRatingSchema = z.object({
  score: z.number().int().min(1, 'La note doit être comprise entre 1 et 5').max(5, 'La note doit être comprise entre 1 et 5'),
  comment: z.string().max(500, 'Le commentaire ne doit pas dépasser 500 caractères').optional(),
});

export type CreateRatingDto = z.infer<typeof CreateRatingSchema>;

export const ModerateRatingSchema = z.object({
  status: z.enum([RatingStatus.APPROVED, RatingStatus.REJECTED]),
});

export type ModerateRatingDto = z.infer<typeof ModerateRatingSchema>;
