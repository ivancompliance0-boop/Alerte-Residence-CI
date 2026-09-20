import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { BoostTier, BoostStatus } from '@alerte-residence/shared';
import { Property } from './property.entity';

@Entity('property_boosts')
export class PropertyBoost {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  propertyId!: string;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propertyId' })
  property!: Property;

  @Column({ type: 'enum', enum: BoostTier })
  tier!: BoostTier;

  @Column({ type: 'int' })
  amountCfa!: number;

  @Column({ type: 'int' })
  durationDays!: number;

  @Column({ type: 'enum', enum: BoostStatus, default: BoostStatus.PENDING })
  status!: BoostStatus;

  @Column({ type: 'timestamptz', nullable: true })
  startsAt?: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  endsAt?: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
