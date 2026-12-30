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
import { PropertyType, PropertyStatus } from '@alerte-residence/shared';
import { User } from './user.entity';
import { Organization } from './organization.entity';
import { PropertyPhoto } from './property-photo.entity';

@Entity('properties')
export class Property {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'enum', enum: PropertyType })
  type!: PropertyType;

  @Column({ type: 'enum', enum: PropertyStatus, default: PropertyStatus.DRAFT })
  status!: PropertyStatus;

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

  @Column({ type: 'int', default: 1 })
  bedrooms!: number;

  @Column({ type: 'int', default: 1 })
  bathrooms!: number;

  @Column({ type: 'int', default: 2 })
  maxGuests!: number;

  @Column({ type: 'simple-array', default: '' })
  amenities!: string[];

  @Column({ type: 'int' })
  pricePerNightCfa!: number;

  @Column({ type: 'int', default: 0 })
  cleaningFeeCfa!: number;

  @Column({ type: 'int', default: 1 })
  minStayNights!: number;

  @Column({ type: 'float', default: 0 })
  trustScore!: number;

  /** Renseigné quand l'équipe retire l'annonce : l'hôte ne peut alors plus la republier lui-même. */
  @Column({ type: 'timestamptz', nullable: true })
  moderatedAt?: Date | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  moderationReason?: string | null;

  @Column({ type: 'uuid' })
  ownerId!: string;

  @ManyToOne(() => User, (user) => user.properties, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner!: User;

  @Column({ type: 'uuid', nullable: true })
  organizationId?: string | null;

  @ManyToOne(() => Organization, (org) => org.managedProperties, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'organizationId' })
  organization?: Organization | null;

  @OneToMany(() => PropertyPhoto, (photo) => photo.property, { cascade: true })
  photos!: PropertyPhoto[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
