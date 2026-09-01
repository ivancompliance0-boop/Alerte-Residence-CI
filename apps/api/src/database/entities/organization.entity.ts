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
import { Report } from './report.entity';
import { Subscription } from './subscription.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 100 })
  sector!: string;

  @Column({ type: 'varchar', length: 50, default: 'syndic' })
  type!: 'syndic' | 'public_utility' | 'municipality' | 'private_service';

  @Column({ type: 'varchar', length: 100, nullable: true })
  commune?: string | null;

  @Column({ type: 'varchar', length: 255 })
  contactEmail!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  contactPhone?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  entitledUntil?: Date | null;

  @Column({ type: 'enum', enum: SubscriptionPlan, default: SubscriptionPlan.SYNDIC_RESIDENCE })
  subscriptionPlan!: SubscriptionPlan;

  @OneToMany(() => User, (user) => user.organization)
  members!: User[];

  @OneToMany(() => Report, (report) => report.assignedOrganization)
  assignedReports!: Report[];

  @OneToMany(() => Subscription, (sub) => sub.organization)
  subscriptions!: Subscription[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
