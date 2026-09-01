import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'varchar', length: 100 })
  action!: string;

  @Column({ type: 'varchar', length: 100 })
  entityName!: string;

  @Index()
  @Column({ type: 'varchar', length: 100, nullable: true })
  entityId?: string | null;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  userId?: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  userEmail?: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  userRole?: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  ipAddress?: string | null;

  @Column({ type: 'jsonb', nullable: true })
  details?: Record<string, any> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
