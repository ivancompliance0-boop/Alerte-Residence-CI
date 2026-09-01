import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { ReportStatus, ReportSeverity, CategoryCode } from '@alerte-residence/shared';
import { User } from './user.entity';
import { Organization } from './organization.entity';
import { Attachment } from './attachment.entity';
import { StatusHistory } from './status-history.entity';

@Entity('reports')
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'uuid', nullable: true })
  clientId?: string | null;

  @Column({ type: 'varchar', length: 150 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'enum', enum: CategoryCode })
  category!: CategoryCode;

  @Column({ type: 'enum', enum: ReportSeverity, default: ReportSeverity.MEDIUM })
  severity!: ReportSeverity;

  @Column({ type: 'enum', enum: ReportStatus, default: ReportStatus.SUBMITTED })
  status!: ReportStatus;

  // PostGIS spatial Point (SRID 4326: WGS84)
  @Index({ spatial: true })
  @Column({
    type: 'geometry',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: false,
  })
  location!: string | { type: string; coordinates: [number, number] };

  @Column({ type: 'varchar', length: 255, nullable: true })
  addressDetails?: string | null;

  @Column({ type: 'varchar', length: 100 })
  commune!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  residenceName?: string | null;

  @Column({ type: 'uuid', nullable: true })
  userId?: string | null;

  @ManyToOne(() => User, (user) => user.reports, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'userId' })
  user?: User | null;

  @Column({ type: 'uuid', nullable: true })
  assignedOrganizationId?: string | null;

  @ManyToOne(() => Organization, (org) => org.assignedReports, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assignedOrganizationId' })
  assignedOrganization?: Organization | null;

  @Column({ type: 'uuid', nullable: true })
  assignedUserId?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assignedUserId' })
  assignedUser?: User | null;

  @Column({ type: 'boolean', default: false })
  suspectedDuplicate!: boolean;

  @Column({ type: 'uuid', nullable: true })
  duplicateOfReportId?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  rejectionReason?: string | null;

  @Column({ type: 'text', nullable: true })
  resolutionNotes?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  slaDeadline?: Date | null;

  @Column({ type: 'boolean', default: false })
  slaEscalated!: boolean;

  @Column({ type: 'int', default: 0 })
  slaEscalationLevel!: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastSlaCheckAt?: Date | null;

  @OneToMany(() => Attachment, (attachment) => attachment.report, { cascade: true })
  attachments!: Attachment[];

  @OneToMany(() => StatusHistory, (history) => history.report, { cascade: true })
  statusHistory!: StatusHistory[];

  @CreateDateColumn({ type: 'timestamptz' })
  submittedAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt?: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  closedAt?: Date | null;
}
