import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Organization } from './organization.entity';

@Entity('activity_reports')
export class ActivityReport {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  ownerId?: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'ownerId' })
  owner?: User | null;

  @Column({ type: 'uuid', nullable: true })
  organizationId?: string | null;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'organizationId' })
  organization?: Organization | null;

  @Column({ type: 'date' })
  periodStart!: string;

  @Column({ type: 'date' })
  periodEnd!: string;

  @Column({ type: 'int' })
  totalBookings!: number;

  @Column({ type: 'int' })
  totalRevenueCfa!: number;

  @Column({ type: 'float' })
  occupancyRate!: number;

  @Column({ type: 'jsonb' })
  byProperty!: Array<{ propertyId: string; title: string; bookings: number; revenueCfa: number }>;

  @CreateDateColumn({ type: 'timestamptz' })
  generatedAt!: Date;
}
