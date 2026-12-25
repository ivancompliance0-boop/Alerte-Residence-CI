import { MigrationInterface, QueryRunner } from 'typeorm';

export class AccountSuspension1740000000000 implements MigrationInterface {
  name = 'AccountSuspension1740000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "suspendedAt" timestamptz NULL;`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "suspendedAt";`);
  }
}
