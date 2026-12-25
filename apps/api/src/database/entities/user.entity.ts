import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { UserRole, AgencyRole, SubscriptionPlan } from '@alerte-residence/shared';
import { Organization } from './organization.entity';
import { Property } from './property.entity';
import { Booking } from './booking.entity';
import { RefreshToken } from './refresh-token.entity';
import { Notification } from './notification.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone?: string | null;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.TRAVELER })
  role!: UserRole;

  @Column({ type: 'varchar', length: 100, nullable: true })
  commune?: string | null;

  @Column({ type: 'uuid', nullable: true })
  organizationId?: string | null;

  @ManyToOne(() => Organization, (org) => org.members, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'organizationId' })
  organization?: Organization | null;

  @Column({ type: 'enum', enum: AgencyRole, nullable: true })
  agencyRole?: AgencyRole | null;

  @Column({ type: 'timestamptz', nullable: true })
  premiumUntil?: Date | null;

  @Column({ type: 'enum', enum: SubscriptionPlan, nullable: true })
  subscriptionPlan?: SubscriptionPlan | null;

  @Column({ type: 'int', default: 0 })
  failedLoginAttempts!: number;

  @Column({ type: 'timestamptz', nullable: true })
  lockedUntil?: Date | null;

  /** Suspension décidée par le back-office : bloque connexion, renouvellement et requêtes. */
  @Column({ type: 'timestamptz', nullable: true })
  suspendedAt?: Date | null;

  @OneToMany(() => Property, (property) => property.owner)
  properties!: Property[];

  @OneToMany(() => Booking, (booking) => booking.guestUser)
  bookings!: Booking[];

  @OneToMany(() => RefreshToken, (token) => token.user)
  refreshTokens!: RefreshToken[];

  @OneToMany(() => Notification, (notif) => notif.user)
  notifications!: Notification[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
