import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMigration1700000000000 implements MigrationInterface {
  name = 'InitialMigration1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Activer PostGIS
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis;`);

    // 2. Types ENUM
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "user_role_enum" AS ENUM ('citizen', 'moderator', 'org_member', 'admin');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "report_status_enum" AS ENUM ('submitted', 'triaging', 'validated', 'rejected', 'assigned', 'in_progress', 'resolved', 'closed');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "report_severity_enum" AS ENUM ('low', 'medium', 'high', 'critical');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "category_code_enum" AS ENUM ('eau_assainissement', 'electricite_eclairage', 'voirie_chaussee', 'gestion_residence', 'ordures_dechets', 'securite_voisinage', 'nuisances_sonores', 'espaces_verts', 'telecom_fibre', 'autre');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "subscription_plan_enum" AS ENUM ('citizen_premium', 'syndic_residence', 'organization_pro', 'collectivity_institution');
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

    // 3. Table organizations
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "organizations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(150) NOT NULL,
        "sector" character varying(100) NOT NULL,
        "type" character varying(50) NOT NULL DEFAULT 'syndic',
        "commune" character varying(100),
        "contactEmail" character varying(255) NOT NULL,
        "contactPhone" character varying(30),
        "entitledUntil" TIMESTAMP WITH TIME ZONE,
        "subscriptionPlan" "subscription_plan_enum" NOT NULL DEFAULT 'syndic_residence',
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
        "role" "user_role_enum" NOT NULL DEFAULT 'citizen',
        "commune" character varying(100),
        "residenceName" character varying(150),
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

    // 5. Table categories
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "categories" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" "category_code_enum" NOT NULL,
        "name" character varying(150) NOT NULL,
        "sector" character varying(100) NOT NULL,
        "description" text,
        "icon" character varying(50) NOT NULL DEFAULT 'wrench',
        "displayOrder" integer NOT NULL DEFAULT 0,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_categories_code" UNIQUE ("code"),
        CONSTRAINT "PK_categories" PRIMARY KEY ("id")
      );
    `);

    // 6. Table reports
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "reports" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "clientId" uuid,
        "title" character varying(150) NOT NULL,
        "description" text NOT NULL,
        "category" "category_code_enum" NOT NULL,
        "severity" "report_severity_enum" NOT NULL DEFAULT 'medium',
        "status" "report_status_enum" NOT NULL DEFAULT 'submitted',
        "location" geometry(Point,4326) NOT NULL,
        "addressDetails" character varying(255),
        "commune" character varying(100) NOT NULL,
        "residenceName" character varying(150),
        "userId" uuid,
        "assignedOrganizationId" uuid,
        "assignedUserId" uuid,
        "suspectedDuplicate" boolean NOT NULL DEFAULT false,
        "duplicateOfReportId" uuid,
        "rejectionReason" character varying(500),
        "resolutionNotes" text,
        "slaDeadline" TIMESTAMP WITH TIME ZONE,
        "slaEscalated" boolean NOT NULL DEFAULT false,
        "slaEscalationLevel" integer NOT NULL DEFAULT 0,
        "lastSlaCheckAt" TIMESTAMP WITH TIME ZONE,
        "submittedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "resolvedAt" TIMESTAMP WITH TIME ZONE,
        "closedAt" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "UQ_reports_clientId" UNIQUE ("clientId"),
        CONSTRAINT "PK_reports" PRIMARY KEY ("id"),
        CONSTRAINT "FK_reports_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_reports_organization" FOREIGN KEY ("assignedOrganizationId") REFERENCES "organizations"("id") ON DELETE SET NULL,
        CONSTRAINT "FK_reports_assigned_user" FOREIGN KEY ("assignedUserId") REFERENCES "users"("id") ON DELETE SET NULL
      );
    `);

    // Index spatial GiST sur la localisation des signalements
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_reports_location_gist" ON "reports" USING GIST ("location");
    `);

    // 7. Table attachments
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "attachments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "reportId" uuid NOT NULL,
        "url" text NOT NULL,
        "thumbnailUrl" text,
        "filename" character varying(255) NOT NULL,
        "mimeType" character varying(100) NOT NULL,
        "sizeBytes" integer NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_attachments" PRIMARY KEY ("id"),
        CONSTRAINT "FK_attachments_report" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE
      );
    `);

    // 8. Table status_history
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "status_history" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "reportId" uuid NOT NULL,
        "fromStatus" "report_status_enum",
        "toStatus" "report_status_enum" NOT NULL,
        "actorId" uuid,
        "actorName" character varying(150),
        "actorRole" "user_role_enum",
        "comment" text,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_status_history" PRIMARY KEY ("id"),
        CONSTRAINT "FK_status_history_report" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_status_history_actor" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL
      );
    `);

    // 9. Table subscriptions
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

    // 10. Table payments
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "payments" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "subscriptionId" uuid NOT NULL,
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
        CONSTRAINT "FK_payments_subscription" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE
      );
    `);

    // 11. Table idempotency_keys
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

    // 12. Table refresh_tokens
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

    // 13. Table password_reset_tokens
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

    // 14. Table notifications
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

    // 15. Table audit_logs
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
    await queryRunner.query(`DROP TABLE IF EXISTS "status_history" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "attachments" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "reports" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "categories" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organizations" CASCADE;`);
  }
}
