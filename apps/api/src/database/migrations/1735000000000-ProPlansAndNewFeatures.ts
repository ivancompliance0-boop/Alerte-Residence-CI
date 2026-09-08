import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProPlansAndNewFeatures1735000000000 implements MigrationInterface {
  name = 'ProPlansAndNewFeatures1735000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Restructuration de la grille tarifaire : owner_starter/owner_pro/agency_business/enterprise_b2b
    //    -> pro_basic_1/pro_basic_2/pro_argent/pro_golden (mapping 1:1 par ordre croissant de prix,
    //    pour préserver le palier relatif de tout abonnement déjà souscrit en production).
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" DROP DEFAULT;`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE varchar USING "subscriptionPlan"::varchar;`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE varchar USING "plan"::varchar;`);
    await queryRunner.query(`DROP TYPE "subscription_plan_enum";`);
    await queryRunner.query(`CREATE TYPE "subscription_plan_enum" AS ENUM ('pro_basic_1', 'pro_basic_2', 'pro_argent', 'pro_golden');`);

    await queryRunner.query(`
      UPDATE "organizations" SET "subscriptionPlan" = CASE "subscriptionPlan"
        WHEN 'owner_starter' THEN 'pro_basic_1'
        WHEN 'owner_pro' THEN 'pro_basic_2'
        WHEN 'agency_business' THEN 'pro_argent'
        WHEN 'enterprise_b2b' THEN 'pro_golden'
        ELSE 'pro_basic_1'
      END;
    `);
    await queryRunner.query(`
      UPDATE "subscriptions" SET "plan" = CASE "plan"
        WHEN 'owner_starter' THEN 'pro_basic_1'
        WHEN 'owner_pro' THEN 'pro_basic_2'
        WHEN 'agency_business' THEN 'pro_argent'
        WHEN 'enterprise_b2b' THEN 'pro_golden'
        ELSE 'pro_basic_1'
      END;
    `);

    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE "subscription_plan_enum" USING "subscriptionPlan"::"subscription_plan_enum";`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'pro_basic_1';`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE "subscription_plan_enum" USING "plan"::"subscription_plan_enum";`);

    // 2. Numéro d'agrément agence (Ministère de la Construction et de l'Urbanisme)
    await queryRunner.query(`ALTER TABLE "organizations" ADD COLUMN IF NOT EXISTS "agencyLicenseNumber" character varying(100);`);

    // 2bis. Formule Pro d'un propriétaire individuel (dénormalisée sur users, comme organizations.subscriptionPlan)
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "subscriptionPlan" "subscription_plan_enum";`);

    // 3. Rôle interne agence (Manager / Membre)
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "agency_role_enum" AS ENUM ('manager', 'staff');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "agencyRole" "agency_role_enum";`);
    // Les comptes agence existants (créateurs de leur organisation) deviennent Manager par défaut.
    await queryRunner.query(`UPDATE "users" SET "agencyRole" = 'manager' WHERE "role" = 'agency_staff' AND "organizationId" IS NOT NULL AND "agencyRole" IS NULL;`);

    // 4. Chat intégré (messagerie par réservation)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "chat_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "bookingId" uuid NOT NULL,
        "senderId" uuid NOT NULL,
        "body" text NOT NULL,
        "readAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_chat_messages" PRIMARY KEY ("id"),
        CONSTRAINT "FK_chat_messages_booking" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_chat_messages_sender" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_chat_messages_booking" ON "chat_messages" ("bookingId");`);

    // 5. Rapport de suivi automatisé (Pro Golden)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "activity_reports" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "ownerId" uuid,
        "organizationId" uuid,
        "periodStart" date NOT NULL,
        "periodEnd" date NOT NULL,
        "totalBookings" integer NOT NULL,
        "totalRevenueCfa" integer NOT NULL,
        "occupancyRate" double precision NOT NULL,
        "byProperty" jsonb NOT NULL,
        "generatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_activity_reports" PRIMARY KEY ("id"),
        CONSTRAINT "FK_activity_reports_owner" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_activity_reports_organization" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE
      );
    `);

    // 6. Messages du formulaire "Nous contacter"
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "contact_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(150) NOT NULL,
        "email" character varying(255) NOT NULL,
        "subject" character varying(200) NOT NULL,
        "message" text NOT NULL,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_contact_messages" PRIMARY KEY ("id")
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "contact_messages" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "activity_reports" CASCADE;`);
    await queryRunner.query(`DROP TABLE IF EXISTS "chat_messages" CASCADE;`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "subscriptionPlan";`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "agencyRole";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "agency_role_enum";`);
    await queryRunner.query(`ALTER TABLE "organizations" DROP COLUMN IF EXISTS "agencyLicenseNumber";`);

    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" DROP DEFAULT;`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE varchar USING "subscriptionPlan"::varchar;`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE varchar USING "plan"::varchar;`);
    await queryRunner.query(`DROP TYPE "subscription_plan_enum";`);
    await queryRunner.query(`CREATE TYPE "subscription_plan_enum" AS ENUM ('owner_starter', 'owner_pro', 'agency_business', 'enterprise_b2b');`);
    await queryRunner.query(`
      UPDATE "organizations" SET "subscriptionPlan" = CASE "subscriptionPlan"
        WHEN 'pro_basic_1' THEN 'owner_starter'
        WHEN 'pro_basic_2' THEN 'owner_pro'
        WHEN 'pro_argent' THEN 'agency_business'
        WHEN 'pro_golden' THEN 'enterprise_b2b'
        ELSE 'owner_starter'
      END;
    `);
    await queryRunner.query(`
      UPDATE "subscriptions" SET "plan" = CASE "plan"
        WHEN 'pro_basic_1' THEN 'owner_starter'
        WHEN 'pro_basic_2' THEN 'owner_pro'
        WHEN 'pro_argent' THEN 'agency_business'
        WHEN 'pro_golden' THEN 'enterprise_b2b'
        ELSE 'owner_starter'
      END;
    `);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE "subscription_plan_enum" USING "subscriptionPlan"::"subscription_plan_enum";`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'owner_starter';`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE "subscription_plan_enum" USING "plan"::"subscription_plan_enum";`);
  }
}
