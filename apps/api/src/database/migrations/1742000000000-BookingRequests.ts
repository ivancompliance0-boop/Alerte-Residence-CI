import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * La réservation devient une demande adressée à l'hôte, sans paiement du séjour en ligne :
 * - le statut « pending_payment » devient « pending » (en attente de la réponse de l'hôte) ;
 * - le voyageur peut laisser un numéro auquel l'hôte le joint pour cette demande.
 */
export class BookingRequests1742000000000 implements MigrationInterface {
  name = 'BookingRequests1742000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
          WHERE t.typname = 'booking_status_enum' AND e.enumlabel = 'pending_payment'
        ) THEN
          ALTER TYPE "booking_status_enum" RENAME VALUE 'pending_payment' TO 'pending';
        END IF;
      END $$;
    `);
    await queryRunner.query(`ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "guestPhone" varchar(30);`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN IF EXISTS "guestPhone";`);
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
          WHERE t.typname = 'booking_status_enum' AND e.enumlabel = 'pending'
        ) THEN
          ALTER TYPE "booking_status_enum" RENAME VALUE 'pending' TO 'pending_payment';
        END IF;
      END $$;
    `);
  }
}
