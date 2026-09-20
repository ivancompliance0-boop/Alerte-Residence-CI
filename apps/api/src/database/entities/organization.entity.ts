import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { SubscriptionPlan } from '@alerte-residence/shared';
import { User } from './user.entity';
import { Property } from './property.entity';
import { Subscription } from './subscription.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 100 })
  sector!: string;

  @Column({ type: 'varchar', length: 50, default: 'agency' })
  type!: 'agency' | 'individual_owner';

  @Column({ type: 'varchar', length: 100, nullable: true })
  commune?: string | null;

  @Column({ type: 'varchar', length: 255 })
  contactEmail!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  contactPhone?: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  agencyLicenseNumber?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  entitledUntil?: Date | null;

  @Column({ type: 'enum', enum: SubscriptionPlan, default: SubscriptionPlan.PRO_BASIC_2 })
  subscriptionPlan!: SubscriptionPlan;

  @OneToMany(() => User, (user) => user.organization)
  members!: User[];

  @OneToMany(() => Property, (property) => property.organization)
  managedProperties!: Property[];

  @OneToMany(() => Subscription, (sub) => sub.organization)
  subscriptions!: Subscription[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
