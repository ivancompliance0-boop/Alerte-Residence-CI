import { MigrationInterface, QueryRunner } from 'typeorm';

export class FreeTierBoostsAndRatings1738000000000 implements MigrationInterface {
  name = 'FreeTierBoostsAndRatings1738000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Retrait de la formule pro_basic_1 (remplacée par l'Offre départ gratuite, 3 annonces).
    //    Toute donnée existante sur ce plan est mise à niveau vers pro_basic_2 (jamais de perte de droits).
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" DROP DEFAULT;`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE varchar USING "subscriptionPlan"::varchar;`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "subscriptionPlan" TYPE varchar USING "subscriptionPlan"::varchar;`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE varchar USING "plan"::varchar;`);
    await queryRunner.query(`DROP TYPE "subscription_plan_enum";`);
    await queryRunner.query(`CREATE TYPE "subscription_plan_enum" AS ENUM ('pro_basic_2', 'pro_argent', 'pro_golden');`);

    await queryRunner.query(`UPDATE "organizations" SET "subscriptionPlan" = 'pro_basic_2' WHERE "subscriptionPlan" = 'pro_basic_1';`);
    await queryRunner.query(`UPDATE "users" SET "subscriptionPlan" = 'pro_basic_2' WHERE "subscriptionPlan" = 'pro_basic_1';`);
    await queryRunner.query(`UPDATE "subscriptions" SET "plan" = 'pro_basic_2' WHERE "plan" = 'pro_basic_1';`);

    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE "subscription_plan_enum" USING "subscriptionPlan"::"subscription_plan_enum";`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'pro_basic_2';`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "subscriptionPlan" TYPE "subscription_plan_enum" USING "subscriptionPlan"::"subscription_plan_enum";`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE "subscription_plan_enum" USING "plan"::"subscription_plan_enum";`);

    // 2. Mise en avant payante des annonces (boosts)
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "boost_tier_enum" AS ENUM ('booster', 'booster_pro');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "boost_status_enum" AS ENUM ('pending', 'active', 'expired');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "property_boosts" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "propertyId" uuid NOT NULL,
        "tier" "boost_tier_enum" NOT NULL,
        "amountCfa" integer NOT NULL,
        "durationDays" integer NOT NULL,
        "status" "boost_status_enum" NOT NULL DEFAULT 'pending',
        "startsAt" TIMESTAMP WITH TIME ZONE,
        "endsAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_property_boosts" PRIMARY KEY ("id"),
        CONSTRAINT "FK_property_boosts_property" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_property_boosts_property" ON "property_boosts" ("propertyId");`);

    await queryRunner.query(`ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "boostId" uuid;`);
    await queryRunner.query(`
      ALTER TABLE "payments" ADD CONSTRAINT "FK_payments_boost" FOREIGN KEY ("boostId") REFERENCES "property_boosts"("id") ON DELETE CASCADE;
    `);

    // 3. Notes de satisfaction voyageur -> propriétaire (modérées par l'administrateur)
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "rating_status_enum" AS ENUM ('pending', 'approved', 'rejected');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "ratings" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "bookingId" uuid NOT NULL,
        "propertyId" uuid NOT NULL,
        "authorId" uuid NOT NULL,
        "score" integer NOT NULL,
        "comment" text,
        "status" "rating_status_enum" NOT NULL DEFAULT 'pending',
        "moderatedBy" uuid,
        "moderatedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_ratings_booking" UNIQUE ("bookingId"),
        CONSTRAINT "PK_ratings" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ratings_booking" FOREIGN KEY ("bookingId") REFERENCES "bookings"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ratings_property" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_ratings_author" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE
      );
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_ratings_property" ON "ratings" ("propertyId");`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ratings" CASCADE;`);
    await queryRunner.query(`DROP TYPE IF EXISTS "rating_status_enum";`);

    await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "FK_payments_boost";`);
    await queryRunner.query(`ALTER TABLE "payments" DROP COLUMN IF EXISTS "boostId";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "property_boosts" CASCADE;`);
    await queryRunner.query(`DROP TYPE IF EXISTS "boost_status_enum";`);
    await queryRunner.query(`DROP TYPE IF EXISTS "boost_tier_enum";`);

    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" DROP DEFAULT;`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE varchar USING "subscriptionPlan"::varchar;`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "subscriptionPlan" TYPE varchar USING "subscriptionPlan"::varchar;`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE varchar USING "plan"::varchar;`);
    await queryRunner.query(`DROP TYPE "subscription_plan_enum";`);
    await queryRunner.query(`CREATE TYPE "subscription_plan_enum" AS ENUM ('pro_basic_1', 'pro_basic_2', 'pro_argent', 'pro_golden');`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" TYPE "subscription_plan_enum" USING "subscriptionPlan"::"subscription_plan_enum";`);
    await queryRunner.query(`ALTER TABLE "organizations" ALTER COLUMN "subscriptionPlan" SET DEFAULT 'pro_basic_1';`);
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "subscriptionPlan" TYPE "subscription_plan_enum" USING "subscriptionPlan"::"subscription_plan_enum";`);
    await queryRunner.query(`ALTER TABLE "subscriptions" ALTER COLUMN "plan" TYPE "subscription_plan_enum" USING "plan"::"subscription_plan_enum";`);
  }
}
