import { z } from 'zod';
import { UserRole, ReportSeverity, ReportStatus, CategoryCode, SubscriptionPlan, PaymentMethod } from './enums';
import { CI_BOUNDS } from './geo';

export const LocationSchema = z.object({
  latitude: z.number().min(CI_BOUNDS.minLat, 'Latitude hors Côte d\'Ivoire').max(CI_BOUNDS.maxLat, 'Latitude hors Côte d\'Ivoire'),
  longitude: z.number().min(CI_BOUNDS.minLng, 'Longitude hors Côte d\'Ivoire').max(CI_BOUNDS.maxLng, 'Longitude hors Côte d\'Ivoire'),
  accuracy: z.number().optional(),
  address: z.string().optional(),
  commune: z.string().optional(),
  neighborhood: z.string().optional(),
});

export const AttachmentInputSchema = z.object({
  url: z.string().url('URL invalide'),
  filename: z.string().min(1, 'Nom de fichier requis'),
  mimeType: z.string(),
  sizeBytes: z.number().max(20 * 1024 * 1024, 'La taille maximale autorisée est de 20 Mo'),
});

// Création de signalement (Citoyen / Résident)
export const CreateReportSchema = z.object({
  clientId: z.string().uuid('Identifiant client UUID v4 invalide').optional(),
  title: z.string().min(3, 'Le titre doit comporter au moins 3 caractères').max(150, 'Le titre ne doit pas dépasser 150 caractères'),
  description: z.string().min(10, 'La description doit comporter au moins 10 caractères').max(2000, 'La description ne doit pas dépasser 2000 caractères'),
  category: z.nativeEnum(CategoryCode),
  severity: z.nativeEnum(ReportSeverity).default(ReportSeverity.MEDIUM),
  location: LocationSchema,
  addressDetails: z.string().max(255).optional(),
  commune: z.string().min(2, 'La commune est requise'),
  residenceName: z.string().max(120).optional(),
  attachments: z.array(AttachmentInputSchema).default([]),
});

export type CreateReportDto = z.infer<typeof CreateReportSchema>;

// Transition de statut / Modération
export const UpdateReportStatusSchema = z.object({
  status: z.nativeEnum(ReportStatus),
  comment: z.string().max(1000).optional(),
  rejectionReason: z.string().max(500).optional(),
  resolutionNotes: z.string().max(1000).optional(),
  assignedOrganizationId: z.string().uuid().optional(),
  assignedUserId: z.string().uuid().optional(),
  severity: z.nativeEnum(ReportSeverity).optional(),
});

export type UpdateReportStatusDto = z.infer<typeof UpdateReportStatusSchema>;

// Authentification
export const RegisterSchema = z.object({
  email: z.string().email('Adresse email invalide'),
  password: z.string().min(8, 'Le mot de passe doit comporter au moins 8 caractères'),
  fullName: z.string().min(2, 'Le nom complet est requis'),
  phone: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de téléphone ivoirien invalide (ex: 0701020304 ou +2250701020304)').optional(),
  role: z.nativeEnum(UserRole).default(UserRole.CITIZEN),
  commune: z.string().optional(),
  residenceName: z.string().optional(),
  organizationName: z.string().optional(),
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

// Souscription & Paiement
export const CreateSubscriptionSchema = z.object({
  plan: z.nativeEnum(SubscriptionPlan),
  paymentMethod: z.nativeEnum(PaymentMethod),
  phoneNumber: z.string().regex(/^(\+225|00225)?[0-9]{10}$/, 'Numéro de paiement requis').optional(),
  organizationName: z.string().optional(),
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
