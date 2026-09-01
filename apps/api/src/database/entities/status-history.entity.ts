import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ReportStatus, UserRole } from '@alerte-residence/shared';
import { Report } from './report.entity';
import { User } from './user.entity';

@Entity('status_history')
export class StatusHistory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  reportId!: string;

  @ManyToOne(() => Report, (report) => report.statusHistory, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reportId' })
  report!: Report;

  @Column({ type: 'enum', enum: ReportStatus, nullable: true })
  fromStatus?: ReportStatus | null;

  @Column({ type: 'enum', enum: ReportStatus })
  toStatus!: ReportStatus;

  @Column({ type: 'uuid', nullable: true })
  actorId?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'actorId' })
  actor?: User | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  actorName?: string | null;

  @Column({ type: 'enum', enum: UserRole, nullable: true })
  actorRole?: UserRole | null;

  @Column({ type: 'text', nullable: true })
  comment?: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
