import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User, Organization, Property, PropertyPhoto } from '../entities';
import { UserRole, PropertyType, PropertyStatus, SubscriptionPlan, AgencyRole } from '@alerte-residence/shared';

const PLACEHOLDER_PHOTO_URL = 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200';

async function runSeed() {
  // Les comptes de démo partagent un mot de passe public : jamais en production.
  // Le compte interne de production se crée avec `pnpm --filter @alerte-residence/api admin:create`.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed de démonstration interdit en production (NODE_ENV=production).');
  }

  console.log('==> Starting Alerte Résidence CI database seed...');
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);
  const orgRepo = AppDataSource.getRepository(Organization);
  const propertyRepo = AppDataSource.getRepository(Property);
  const photoRepo = AppDataSource.getRepository(PropertyPhoto);

  // 1. Initialiser une agence de démonstration
  console.log('--> Seeding agency...');
  let agency = await orgRepo.findOne({ where: { contactEmail: 'contact@riviera-conciergerie.ci' } });
  if (!agency) {
    agency = await orgRepo.save(
      orgRepo.create({
        name: 'Riviera Conciergerie',
        sector: 'Agence Immobilière & Conciergerie',
        type: 'agency',
        commune: 'Cocody',
        contactEmail: 'contact@riviera-conciergerie.ci',
        contactPhone: '+2250701020304',
        entitledUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
        subscriptionPlan: SubscriptionPlan.PRO_ARGENT,
      }),
    );
  }

  // 2. Initialiser les utilisateurs de démonstration
  console.log('--> Seeding demo users...');
  const defaultPasswordHash = await bcrypt.hash('MotDePasse2026!', 10);

  const usersData = [
    {
      email: 'admin@alerte-residence.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Amadou Koné',
      phone: '+2250701010101',
      role: UserRole.ADMIN,
      commune: 'Plateau',
      premiumUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    },
    {
      email: 'proprietaire@example.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Jean-Marc Kouassi (Propriétaire)',
      phone: '+2250703030303',
      role: UserRole.OWNER,
      commune: 'Cocody',
      premiumUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
      subscriptionPlan: SubscriptionPlan.PRO_BASIC_2,
    },
    {
      email: 'agence@riviera-conciergerie.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Awa Traoré (Conciergerie Riviera)',
      phone: '+2250702020202',
      role: UserRole.AGENCY_STAFF,
      commune: 'Cocody',
      organizationId: agency.id,
      agencyRole: AgencyRole.MANAGER,
      premiumUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    },
    {
      email: 'voyageur@example.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Fatou Diallo (Voyageuse)',
      phone: '+2250704040404',
      role: UserRole.TRAVELER,
      commune: 'Cocody',
    },
  ];

  const savedUsers: Record<string, User> = {};
  for (const u of usersData) {
    let user = await userRepo.findOne({ where: { email: u.email } });
    if (!user) {
      user = await userRepo.save(userRepo.create(u));
    }
    savedUsers[u.email] = user;
  }

  // 3. Initialiser des annonces de démonstration réparties sur plusieurs communes
  console.log('--> Seeding demo properties with PostGIS coordinates...');
  const owner = savedUsers['proprietaire@example.ci'];

  const existingPropertiesCount = await propertyRepo.count();
  if (existingPropertiesCount === 0 && owner) {
    const demoProperties = [
      {
        title: 'Studio moderne climatisé — Riviera Cocody',
        description: 'Studio entièrement meublé et climatisé, Wi-Fi haut débit, idéal pour séjour professionnel court à Cocody.',
        type: PropertyType.STUDIO,
        status: PropertyStatus.PUBLISHED,
        location: { type: 'Point', coordinates: [-3.9870, 5.3599] },
        commune: 'Cocody',
        addressDetails: 'Boulevard de France, Riviera 3',
        bedrooms: 1,
        bathrooms: 1,
        maxGuests: 2,
        amenities: ['wifi', 'climatisation', 'cuisine_equipee', 'parking'],
        pricePerNightCfa: 22000,
        cleaningFeeCfa: 5000,
        minStayNights: 1,
        ownerId: owner.id,
      },
      {
        title: 'Appartement 2 chambres vue lagune — Plateau',
        description: 'Bel appartement 2 chambres au cœur des affaires du Plateau, cuisine équipée, sécurité 24h/24.',
        type: PropertyType.APPARTEMENT,
        status: PropertyStatus.PUBLISHED,
        location: { type: 'Point', coordinates: [-4.0197, 5.3255] },
        commune: 'Plateau',
        addressDetails: 'Avenue Chardy',
        bedrooms: 2,
        bathrooms: 2,
        maxGuests: 4,
        amenities: ['wifi', 'climatisation', 'ascenseur', 'securite_24h'],
        pricePerNightCfa: 38000,
        cleaningFeeCfa: 7000,
        minStayNights: 2,
        ownerId: owner.id,
      },
      {
        title: 'Villa piscine 4 chambres — Bingerville',
        description: 'Grande villa familiale avec piscine privée et jardin, parfaite pour les séjours en groupe ou en famille.',
        type: PropertyType.VILLA,
        status: PropertyStatus.PUBLISHED,
        location: { type: 'Point', coordinates: [-3.8953, 5.3558] },
        commune: 'Bingerville',
        addressDetails: 'Route du Val Doré',
        bedrooms: 4,
        bathrooms: 3,
        maxGuests: 8,
        amenities: ['wifi', 'piscine', 'jardin', 'parking', 'generateur'],
        pricePerNightCfa: 95000,
        cleaningFeeCfa: 15000,
        minStayNights: 2,
        ownerId: owner.id,
        organizationId: agency.id,
      },
      {
        title: 'Chambre meublée cosy — Marcory Zone 4',
        description: 'Chambre meublée simple et propre, proche des commodités, idéale pour un court séjour économique.',
        type: PropertyType.CHAMBRE_MEUBLEE,
        status: PropertyStatus.PUBLISHED,
        location: { type: 'Point', coordinates: [-3.9818, 5.3048] },
        commune: 'Marcory',
        addressDetails: 'Zone 4C, Rue des Majorettes',
        bedrooms: 1,
        bathrooms: 1,
        maxGuests: 1,
        amenities: ['wifi', 'ventilateur'],
        pricePerNightCfa: 12000,
        cleaningFeeCfa: 2000,
        minStayNights: 1,
        ownerId: owner.id,
      },
      {
        title: 'Appartement standing conciergerie — Marcory',
        description: 'Appartement géré par conciergerie professionnelle, ménage inclus, check-in autonome 24h/24.',
        type: PropertyType.APPARTEMENT,
        status: PropertyStatus.PUBLISHED,
        location: { type: 'Point', coordinates: [-3.9525, 5.2952] },
        commune: 'Koumassi',
        addressDetails: 'Boulevard du Cameroun',
        bedrooms: 1,
        bathrooms: 1,
        maxGuests: 3,
        amenities: ['wifi', 'climatisation', 'menage_inclus'],
        pricePerNightCfa: 28000,
        cleaningFeeCfa: 5000,
        minStayNights: 1,
        ownerId: owner.id,
        organizationId: agency.id,
      },
      {
        title: 'Studio bord de mer — Grand-Bassam',
        description: 'Studio à deux pas de la plage de Grand-Bassam, parfait pour un week-end détente en famille.',
        type: PropertyType.STUDIO,
        status: PropertyStatus.PUBLISHED,
        location: { type: 'Point', coordinates: [-3.7388, 5.2104] },
        commune: 'Grand-Bassam',
        addressDetails: 'Route de la Corniche',
        bedrooms: 1,
        bathrooms: 1,
        maxGuests: 2,
        amenities: ['wifi', 'climatisation', 'proche_plage'],
        pricePerNightCfa: 25000,
        cleaningFeeCfa: 4000,
        minStayNights: 1,
        ownerId: owner.id,
      },
    ];

    for (const p of demoProperties) {
      const saved = (await propertyRepo.save(propertyRepo.create(p as any))) as unknown as Property;
      await photoRepo.save(
        photoRepo.create({
          propertyId: saved.id,
          url: PLACEHOLDER_PHOTO_URL,
          filename: 'placeholder.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 0,
          displayOrder: 0,
        }),
      );
    }
  }

  console.log('==> Database seed completed successfully!');
  await AppDataSource.destroy();
}

runSeed().catch((err) => {
  console.error('Error during database seed:', err);
  process.exit(1);
});
