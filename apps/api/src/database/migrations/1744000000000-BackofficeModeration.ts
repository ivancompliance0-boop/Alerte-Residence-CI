import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Outils de l'espace administrateur :
 * - une annonce retirée par l'équipe garde la date et le motif du retrait ;
 * - un message de contact peut être marqué comme traité.
 */
export class BackofficeModeration1744000000000 implements MigrationInterface {
  name = 'BackofficeModeration1744000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "moderatedAt" timestamptz;`);
    await queryRunner.query(`ALTER TABLE "properties" ADD COLUMN IF NOT EXISTS "moderationReason" varchar(300);`);
    await queryRunner.query(`ALTER TABLE "contact_messages" ADD COLUMN IF NOT EXISTS "handledAt" timestamptz;`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "contact_messages" DROP COLUMN IF EXISTS "handledAt";`);
    await queryRunner.query(`ALTER TABLE "properties" DROP COLUMN IF EXISTS "moderationReason";`);
    await queryRunner.query(`ALTER TABLE "properties" DROP COLUMN IF EXISTS "moderatedAt";`);
  }
}
