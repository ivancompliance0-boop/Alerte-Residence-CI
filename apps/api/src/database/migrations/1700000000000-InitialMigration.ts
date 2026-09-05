import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1700000000000 implements MigrationInterface {
  name = 'InitialMigration1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Activer PostGIS
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis;`);

    // 2. Types ENUM
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "user_role_enum" AS ENUM ('traveler', 'owner', 'agency_staff', 'admin');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "property_type_enum" AS ENUM ('studio', 'appartement', 'villa', 'chambre_meublee');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "property_status_enum" AS ENUM ('draft', 'published', 'suspended');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "booking_status_enum" AS ENUM ('pending_payment', 'confirmed', 'cancelled', 'completed', 'rejected');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "subscription_plan_enum" AS ENUM ('owner_starter', 'owner_pro', 'agency_business', 'enterprise_b2b');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "subscription_status_enum" AS ENUM ('pending', 'active', 'expired', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payment_method_enum" AS ENUM ('wave', 'orange_money', 'mtn_momo', 'moov_money', 'card', 'mock');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "payment_status_enum" AS ENUM ('pending', 'success', 'failed', 'cancelled');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    // 3. Table organizations (agences / conciergeries)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "organizations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(150) NOT NULL,
        "sector" character varying(100) NOT NULL,
        "type" character varying(50) NOT NULL DEFAULT 'agency',
        "commune" character varying(100),
        "contactEmail" character varying(255) NOT NULL,
        "contactPhone" character varying(30),
        "entitledUntil" TIMESTAMP WITH TIME ZONE,
        "subscriptionPlan" "subscription_plan_enum" NOT NULL DEFAULT 'owner_starter',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_organizations" PRIMARY KEY ("id")
      );
    `);

    // 4. Table users
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying(255) NOT NULL,
        "passwordHash" character varying(255) NOT NULL,
        "fullName" character varying(150) NOT NULL,
        "phone" character varying(30),
        "role" "user_role_enum" NOT NULL DEFAULT 'traveler',
        "commune" character varying(100),
        "organizationId" uuid,
        "premiumUntil" TIMESTAMP WITH TIME ZONE,
        "failedLoginAttempts" integer NOT NULL DEFAULT 0,
        "lockedUntil" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "FK_users_organization" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL
      );
    `);

    // 5. Table properties (annonces de résidences meublées)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "properties" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" character varying(150) NOT NULL,
        "description" text NOT NULL,
        "type" "property_type_enum" NOT NULL,
        "status" "property_status_enum" NOT NULL DEFAULT 'draft',
        "location" geometry(Point,4326) NOT NULL,
        "addressDetails" character varying(255),
        "commune" character varying(100) NOT NULL,
        "bedrooms" integer NOT NULL DEFAULT 1,
        "bathrooms" integer NOT NULL DEFAULT 1,
        "maxGuests" integer NOT NULL DEFAULT 2,
        "amenities" text NOT NULL DEFAULT '',
        "pricePerNightCfa" integer NOT NULL,
        "cleaningFeeCfa" integer NOT NULL DEFAULT 0,
        "minStayNights" integer NOT NULL DEFAULT 1,
        "trustScore" double precision NOT NULL DEFAULT 0,
        "ownerId" uuid NOT NULL,
        "organizationId" uuid,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_properties" PRIMARY KEY ("id"),
        CONSTRAINT "FK_properties_owner" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_properties_organization" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL
      );
    `);

    // Index spatial GiST sur la localisation des biens
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_properties_location_gist" ON "properties" USING GIST ("location");
    `);

    // 6. Table property_photos
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "property_photos" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "propertyId" uuid NOT NULL,
        "url" text NOT NULL,
        "thumbnailUrl" text,
        "filename" character varying(255) NOT NULL,
        "mimeType" character varying(100) NOT NULL,
        "sizeBytes" integer NOT NULL,
        "displayOrder" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_property_photos" PRIMARY KEY ("id"),
        CONSTRAINT "FK_property_photos_property" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE
      );
    `);

    // 7. Table bookings (réservations)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "bookings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "clientId" uuid,
        "propertyId" uuid NOT NULL,
        "guestUserId" uuid NOT NULL,
        "checkInDate" date NOT NULL,
        "checkOutDate" date NOT NULL,
        "guestsCount" integer NOT NULL,
        "nightsCount" integer NOT NULL,
        "pricePerNightSnapshot" integer NOT NULL,
        "cleaningFeeSnapshot" integer NOT NULL,
        "totalAmountCfa" integer NOT NULL,
        "status" "booking_status_enum" NOT NULL DEFAULT 'pending_payment',
        "cancellationReason" character varying(500),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_bookings_clientId" UNIQUE ("clientId"),
        CONSTRAINT "PK_bookings" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bookings_property" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_bookings_guest" FOREIGN KEY ("guestUserId") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);

    // Index composite pour les requêtes de chevauchement de dates
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_bookings_property_dates" ON "bookings" ("propertyId", "checkInDate", "checkOutDate");
    `);

    // 8. Table subscriptions
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "subscriptions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "userId" uuid,
        "organizationId" uuid,
        "plan" "subscription_plan_enum" NOT NULL,
        "status" "subscription_status_enum" NOT NULL DEFAULT 'pending',
        "amountCfa" integer NOT NULL,
        "durationMonths" integer NOT NULL DEFAULT 1,
        "startsAt" TIMESTAMP WITH TIME ZONE,
        "endsAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_subscriptions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_subscriptions_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_subscriptions_organization" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL
      );
    `);

    // 9. Table payments (sert un abonnement OU une réservation)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "payments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "subscriptionId" uuid,
        "bookingId" uuid,
        "amountCfa" integer NOT NULL,
        "paymentMethod" "payment_method_enum" NOT NULL,
        "status" "payment_status_enum" NOT NULL DEFAULT 'pending',
        "transactionReference" character varying(100) NOT NULL,
        "gatewayReference" character varying(150),
        "phoneNumber" character varying(30),
        "errorMessage" text,
        "rawGatewayResponse" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_payments_transactionReference" UNIQUE ("transactionReference"),
        CONSTRAINT "PK_payments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_payments_subscription" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_payments_booking" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE
      );
    `);

    // 10. Table idempotency_keys
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "idempotency_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "key" character varying(150) NOT NULL,
        "path" character varying(255) NOT NULL,
        "method" character varying(20) NOT NULL,
        "userId" uuid,
        "statusCode" integer NOT NULL,
        "responseBody" jsonb NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "UQ_idempotency_keys_key" UNIQUE ("key"),
        CONSTRAINT "PK_idempotency_keys" PRIMARY KEY ("id")
      );
    `);

    // 11. Table refresh_tokens
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tokenHash" character varying(255) NOT NULL,
        "userId" uuid NOT NULL,
        "isRevoked" boolean NOT NULL DEFAULT false,
        "userAgent" character varying(255),
        "ipAddress" character varying(60),
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_refresh_tokens_hash" UNIQUE ("tokenHash"),
        CONSTRAINT "PK_refresh_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "FK_refresh_tokens_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);

    // 12. Table password_reset_tokens
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tokenHash" character varying(255) NOT NULL,
        "userId" uuid NOT NULL,
        "isUsed" boolean NOT NULL DEFAULT false,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_password_reset_tokens_hash" UNIQUE ("tokenHash"),
        CONSTRAINT "PK_password_reset_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "FK_password_reset_tokens_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);

    // 13. Table notifications
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "notifications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL,
        "title" character varying(150) NOT NULL,
        "content" text NOT NULL,
        "type" character varying(50) NOT NULL DEFAULT 'info',
        "link" character varying(255),
        "isRead" boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "FK_notifications_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);

    // 14. Table audit_logs
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "action" character varying(100) NOT NULL,
        "entityName" character varying(100) NOT NULL,
        "entityId" character varying(100),
        "userId" uuid,
        "userEmail" character varying(150),
        "userRole" character varying(50),
        "ipAddress" character varying(60),
        "details" jsonb,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "password_reset_tokens" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "refresh_tokens" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "idempotency_keys" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "payments" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "subscriptions" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "bookings" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "property_photos" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "properties" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organizations" CASCADE;`);
  }
}
