import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User } from '../entities';
import { UserRole } from '@alerte-residence/shared';

/**
 * Crée le compte du back-office, ou réinitialise son mot de passe s'il existe déjà.
 * Variables requises : BACKOFFICE_EMAIL, BACKOFFICE_PASSWORD (12 caractères min.), BACKOFFICE_FULL_NAME (optionnel).
 */
async function createBackofficeAccount() {
  const email = (process.env.BACKOFFICE_EMAIL || '').toLowerCase().trim();
  const password = process.env.BACKOFFICE_PASSWORD || '';
  const fullName = (process.env.BACKOFFICE_FULL_NAME || 'Équipe Alerte Résidence').trim();

  if (!email || !email.includes('@')) {
    throw new Error('BACKOFFICE_EMAIL manquant ou invalide.');
  }
  if (password.length < 12) {
    throw new Error('BACKOFFICE_PASSWORD doit comporter au moins 12 caractères.');
  }

  await AppDataSource.initialize();
  const userRepo = AppDataSource.getRepository(User);
  const passwordHash = await bcrypt.hash(password, 12);

  const existing = await userRepo.findOne({ where: { email } });
  if (existing) {
    if (existing.role !== UserRole.ADMIN) {
      throw new Error(`Le compte ${email} existe déjà comme compte utilisateur : choisissez une autre adresse.`);
    }
    existing.passwordHash = passwordHash;
    existing.failedLoginAttempts = 0;
    existing.lockedUntil = null;
    await userRepo.save(existing);
    console.log(`Mot de passe du compte back-office ${email} réinitialisé.`);
  } else {
    await userRepo.save(userRepo.create({ email, passwordHash, fullName, role: UserRole.ADMIN }));
    console.log(`Compte back-office ${email} créé.`);
  }

  await AppDataSource.destroy();
}

createBackofficeAccount().catch((err) => {
  console.error(`Échec : ${err.message}`);
  process.exit(1);
});
