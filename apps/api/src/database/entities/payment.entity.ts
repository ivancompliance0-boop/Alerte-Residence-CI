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
import { PaymentMethod, PaymentStatus } from '@alerte-residence/shared';
import { Subscription } from './subscription.entity';
import { Booking } from './booking.entity';
import { PropertyBoost } from './property-boost.entity';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  subscriptionId?: string | null;

  @ManyToOne(() => Subscription, (sub) => sub.payments, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subscriptionId' })
  subscription?: Subscription | null;

  @Column({ type: 'uuid', nullable: true })
  bookingId?: string | null;

  @ManyToOne(() => Booking, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bookingId' })
  booking?: Booking | null;

  @Column({ type: 'uuid', nullable: true })
  boostId?: string | null;

  @ManyToOne(() => PropertyBoost, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'boostId' })
  boost?: PropertyBoost | null;

  @Column({ type: 'int' })
  amountCfa!: number;

  @Column({ type: 'enum', enum: PaymentMethod })
  paymentMethod!: PaymentMethod;

  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status!: PaymentStatus;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  transactionReference!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  gatewayReference?: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phoneNumber?: string | null;

  @Column({ type: 'text', nullable: true })
  errorMessage?: string | null;

  @Column({ type: 'jsonb', nullable: true })
  rawGatewayResponse?: Record<string, any> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
