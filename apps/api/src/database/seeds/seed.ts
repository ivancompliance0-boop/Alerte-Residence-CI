import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User, Organization, Property, PropertyPhoto } from '../entities';
import { UserRole, PropertyType, PropertyStatus, SubscriptionPlan, AgencyRole } from '@alerte-residence/shared';

/** Ancienne photo unique des annonces de démonstration, remplacée par de vraies séries de photos. */
const LEGACY_PLACEHOLDER_PHOTO_URL = 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200';

/**
 * Vraies photos (Unsplash, usage libre) des annonces de démonstration, dans l'ordre d'affichage.
 * Chaque identifiant a été vérifié : la photo existe et correspond à la pièce annoncée.
 */
const DEMO_PHOTOS: Record<string, string[]> = {
  'Studio moderne climatisé — Riviera Cocody': [
    '1502672260266-1c1ef2d93688', // séjour
    '1493809842364-78817add7ffb', // coin salon
    '1484154218962-a197022b5858', // cuisine
    '1552321554-5fefe8c9ef14', // salle de bain
  ],
  'Appartement 2 chambres vue lagune — Plateau': [
    '1560448204-e02f11c3d0e2', // séjour avec vue
    '1540518614846-7eded433c457', // chambre
    '1556911220-bff31c812dba', // cuisine
    '1584622650111-993a426fbf0a', // salle de bain
    '1545324418-cc1a3fa10c00', // immeuble
  ],
  'Villa piscine 4 chambres — Bingerville': [
    '1613490493576-7fde63acd811', // villa et piscine
    '1600607687939-ce8a6c25118c', // séjour
    '1616594039964-ae9021a400a0', // chambre
    '1507089947368-19c1da9775ae', // cuisine
    '1600566752355-35792bedcfea', // salle de bain
    '1576013551627-0cc20b96c2a7', // jardin et piscine
  ],
  'Chambre meublée cosy — Marcory Zone 4': [
    '1522771739844-6a9f6d5f14af', // chambre
    '1586023492125-27b2c045efd7', // coin détente
    '1560448075-bb485b067938', // salle de bain
  ],
  'Appartement standing conciergerie — Marcory': [
    '1583847268964-b28dc8f51f92', // salon
    '1600210492486-724fe5c67fb0', // séjour
    '1522708323590-d24dbb6b0267', // salle à manger
    '1560185127-6ed189bf02f4', // séjour ouvert
    '1574362848149-11496d93a7c7', // résidence
  ],
  'Studio bord de mer — Grand-Bassam': [
    '1499793983690-e29da59ef1c2', // bord de mer
    '1554995207-c18c203602cb', // séjour
    '1618221195710-dd6b41faaea6', // salon
    '1520250497591-112f2f40a3f4', // piscine
  ],
};

const unsplashUrl = (id: string, width: number) =>
  `https://images.unsplash.com/photo-${id}?w=${width}&q=80&auto=format&fit=crop`;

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
      await propertyRepo.save(propertyRepo.create(p as any));
    }
  }

  // 4. Photos des annonces de démonstration : de vraies photos, plusieurs par bien.
  //    Ne touche qu'aux annonces de démo sans photo ou restées sur l'ancienne photo unique.
  if (owner) {
    console.log('--> Seeding demo property photos...');
    for (const [title, photoIds] of Object.entries(DEMO_PHOTOS)) {
      const property = await propertyRepo.findOne({ where: { title, ownerId: owner.id }, relations: ['photos'] });
      if (!property) continue;

      const current = property.photos || [];
      const onlyLegacy = current.every((photo) => photo.url === LEGACY_PLACEHOLDER_PHOTO_URL);
      if (current.length > 0 && !onlyLegacy) continue;

      if (current.length > 0) await photoRepo.remove(current);
      await photoRepo.save(
        photoIds.map((id, displayOrder) =>
          photoRepo.create({
            propertyId: property.id,
            url: unsplashUrl(id, 1600),
            thumbnailUrl: unsplashUrl(id, 800),
            filename: `${id}.jpg`,
            mimeType: 'image/jpeg',
            sizeBytes: 0,
            displayOrder,
          }),
        ),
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
