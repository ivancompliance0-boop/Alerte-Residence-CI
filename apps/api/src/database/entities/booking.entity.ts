import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { BookingStatus } from '@alerte-residence/shared';
import { Property } from './property.entity';
import { User } from './user.entity';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'uuid', nullable: true })
  clientId?: string | null;

  @Column({ type: 'uuid' })
  propertyId!: string;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propertyId' })
  property!: Property;

  @Column({ type: 'uuid' })
  guestUserId!: string;

  @ManyToOne(() => User, (user) => user.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'guestUserId' })
  guestUser!: User;

  /** Numéro auquel l'hôte peut joindre le voyageur pour cette demande. */
  @Column({ type: 'varchar', length: 30, nullable: true })
  guestPhone?: string | null;

  @Column({ type: 'date' })
  checkInDate!: string;

  @Column({ type: 'date' })
  checkOutDate!: string;

  @Column({ type: 'int' })
  guestsCount!: number;

  @Column({ type: 'int' })
  nightsCount!: number;

  @Column({ type: 'int' })
  pricePerNightSnapshot!: number;

  @Column({ type: 'int' })
  cleaningFeeSnapshot!: number;

  @Column({ type: 'int' })
  totalAmountCfa!: number;

  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING })
  status!: BookingStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  cancellationReason?: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
