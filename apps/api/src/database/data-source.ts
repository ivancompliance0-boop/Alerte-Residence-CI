import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import {
  User,
  Organization,
  Property,
  PropertyPhoto,
  Booking,
  Subscription,
  Payment,
  IdempotencyKey,
  RefreshToken,
  PasswordResetToken,
  Notification,
  AuditLog,
  ChatMessage,
  ActivityReport,
  ContactMessage,
  PropertyBoost,
  Rating,
} from './entities';

// Cherche le .env à la racine du monorepo, quelle que soit la profondeur de nesting :
// ts-node exécute depuis apps/api/src/database (3 niveaux au-dessus de la racine),
// le build compilé nest depuis apps/api/dist/apps/api/src/database (7 niveaux au-dessus).
for (const candidate of ['../../../.env', '../../../../../../../.env']) {
  dotenv.config({ path: path.resolve(__dirname, candidate) });
}
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
const databaseUrl = process.env.DATABASE_URL || 'postgresql://alerte_user:alerte_secret_2026@localhost:5432/alerte_residence_db';
const useSsl = process.env.DATABASE_SSL === 'true' || databaseUrl.includes('supabase') || databaseUrl.includes('render.com') || databaseUrl.includes('neon.tech');

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: databaseUrl,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  extra: {
    connectionTimeoutMillis: 15000,
    query_timeout: 15000,
  },
  entities: [
    User,
    Organization,
    Property,
    PropertyPhoto,
    Booking,
    Subscription,
    Payment,
    IdempotencyKey,
    RefreshToken,
    PasswordResetToken,
    Notification,
    AuditLog,
    ChatMessage,
    ActivityReport,
    ContactMessage,
    PropertyBoost,
    Rating,
  ],
  migrations: [path.join(__dirname, 'migrations/*{.ts,.js}')],
  migrationsRun: true, // Applique automatiquement les migrations au démarrage
  synchronize: false,
  logging: !isProduction ? ['error', 'warn'] : ['error'],
};

export const AppDataSource = new DataSource(dataSourceOptions);
