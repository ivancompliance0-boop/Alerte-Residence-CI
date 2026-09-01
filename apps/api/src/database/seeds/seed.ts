import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User, Organization, Category, Report } from '../entities';
import { UserRole, CategoryCode, ReportSeverity, ReportStatus, SubscriptionPlan } from '@alerte-residence/shared';

async function runSeed() {
  console.log('==> Starting Alerte Résidence CI database seed...');
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);
  const orgRepo = AppDataSource.getRepository(Organization);
  const categoryRepo = AppDataSource.getRepository(Category);
  const reportRepo = AppDataSource.getRepository(Report);

  // 1. Initialiser les Catégories
  console.log('--> Seeding categories...');
  const categoriesData = [
    {
      code: CategoryCode.EAU_ASSAINISSEMENT,
      name: 'Eau & Assainissement',
      sector: 'Distribution & Canalisations',
      description: 'Fuites d\'eau, coupures de desserte, tuyaux crevés, canalisations bouchées ou eaux usées.',
      icon: 'droplets',
      displayOrder: 1,
    },
    {
      code: CategoryCode.ELECTRICITE_ECLAIRAGE,
      name: 'Électricité & Éclairage public',
      sector: 'Énergie & Réseau',
      description: 'Pannes de transformateur, câbles tombés, coupures de courant, lampadaires défectueux.',
      icon: 'zap',
      displayOrder: 2,
    },
    {
      code: CategoryCode.GESTION_RESIDENCE,
      name: 'Gestion de Résidence & Syndic',
      sector: 'Immobilier & Copropriété',
      description: 'Ascenseur en panne, interphone, portail automatique, entretien parties communes, toiture.',
      icon: 'building',
      displayOrder: 3,
    },
    {
      code: CategoryCode.VOIRIE_CHAUSSEE,
      name: 'Voirie & Chaussée',
      sector: 'Infrastructures Urbaines',
      description: 'Nids-de-poule, chaussée dégradée, trottoirs endommagés, plaques d\'égout manquantes.',
      icon: 'cone',
      displayOrder: 4,
    },
    {
      code: CategoryCode.ORDURES_DECHETS,
      name: 'Ordures & Déchets',
      sector: 'Salubrité Publique',
      description: 'Dépôts sauvages, bacs à ordures débordants, non-ramassage des déchets ménagers.',
      icon: 'trash',
      displayOrder: 5,
    },
    {
      code: CategoryCode.SECURITE_VOISINAGE,
      name: 'Sécurité & Voisinage',
      sector: 'Tranquillité & Sûreté',
      description: 'Éclairage défaillant créant une zone à risque, intrusion, sécurité gardiennage.',
      icon: 'shield-alert',
      displayOrder: 6,
    },
    {
      code: CategoryCode.NUISANCES_SONORES,
      name: 'Nuisances Sonores',
      sector: 'Tranquillité Résidentielle',
      description: 'Bruit excessif diurne/nocturne, maquis ou chantiers non réglementés en zone résidentielle.',
      icon: 'volume-2',
      displayOrder: 7,
    },
    {
      code: CategoryCode.ESPACES_VERTS,
      name: 'Espaces Verts & Arbres',
      sector: 'Cadre de Vie',
      description: 'Arbres menaçant de s\'effondrer, branchages sur câbles, herbes hautes non fauchées.',
      icon: 'trees',
      displayOrder: 8,
    },
    {
      code: CategoryCode.TELECOM_FIBRE,
      name: 'Télécoms & Fibre Optique',
      sector: 'Télécommunications',
      description: 'Poteaux télécoms penchés, câbles de fibre arrachés, armoires de rue ouvertes.',
      icon: 'wifi',
      displayOrder: 9,
    },
    {
      code: CategoryCode.AUTRE,
      name: 'Autre Incident',
      sector: 'Divers',
      description: 'Tout autre dysfonctionnement non listé ci-dessus.',
      icon: 'help-circle',
      displayOrder: 10,
    },
  ];

  for (const cat of categoriesData) {
    const existing = await categoryRepo.findOne({ where: { code: cat.code } });
    if (!existing) {
      await categoryRepo.save(categoryRepo.create(cat));
    }
  }

  // 2. Initialiser les Organisations
  console.log('--> Seeding organizations...');
  const orgsData = [
    {
      name: 'Syndic Résidence Riviera Golf',
      sector: 'Gestion Immobilière & Copropriété',
      type: 'syndic' as const,
      commune: 'Cocody',
      contactEmail: 'contact@syndic-riviera.ci',
      contactPhone: '+2250701020304',
      entitledUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
      subscriptionPlan: SubscriptionPlan.SYNDIC_RESIDENCE,
    },
    {
      name: 'Mairie de Cocody — Service Technique & Voirie',
      sector: 'Administration Municipale',
      type: 'municipality' as const,
      commune: 'Cocody',
      contactEmail: 'voirie@mairie-cocody.ci',
      contactPhone: '+2250505060708',
      entitledUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
      subscriptionPlan: SubscriptionPlan.COLLECTIVITY_INSTITUTION,
    },
    {
      name: 'SODECI — Direction Exploitation Abidjan',
      sector: 'Distribution d\'Eau Potable',
      type: 'public_utility' as const,
      commune: 'Plateau',
      contactEmail: 'interventions@sodeci.ci',
      contactPhone: '+2250102030405',
      entitledUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
      subscriptionPlan: SubscriptionPlan.ORGANIZATION_PRO,
    },
  ];

  const savedOrgs: Record<string, Organization> = {};
  for (const o of orgsData) {
    let org = await orgRepo.findOne({ where: { contactEmail: o.contactEmail } });
    if (!org) {
      org = await orgRepo.save(orgRepo.create(o));
    }
    savedOrgs[o.name] = org;
  }

  // 3. Initialiser les Utilisateurs de Démonstration
  console.log('--> Seeding demo users...');
  const defaultPasswordHash = await bcrypt.hash('MotDePasse2026!', 10);

  const usersData = [
    {
      email: 'admin@alerte-residence.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Amadou Koné (Administrateur)',
      phone: '+2250701010101',
      role: UserRole.ADMIN,
      commune: 'Plateau',
      premiumUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    },
    {
      email: 'moderateur@alerte-residence.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Awa Traoré (Modératrice)',
      phone: '+2250702020202',
      role: UserRole.MODERATOR,
      commune: 'Cocody',
      premiumUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    },
    {
      email: 'syndic@riviera-golf.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Jean-Marc Kouassi (Gestionnaire Syndic)',
      phone: '+2250703030303',
      role: UserRole.ORG_MEMBER,
      commune: 'Cocody',
      residenceName: 'Résidence Riviera Golf',
      organizationId: savedOrgs['Syndic Résidence Riviera Golf']?.id,
      premiumUntil: new Date(Date.now() + 365 * 24 * 3600 * 1000),
    },
    {
      email: 'citoyen@example.ci',
      passwordHash: defaultPasswordHash,
      fullName: 'Fatou Diallo (Résidente Cocody)',
      phone: '+2250704040404',
      role: UserRole.CITIZEN,
      commune: 'Cocody',
      residenceName: 'Résidence Les Orangers',
      premiumUntil: new Date(Date.now() + 30 * 24 * 3600 * 1000),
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

  // 4. Initialiser quelques signalements de démonstration avec géométrie PostGIS
  console.log('--> Seeding demo reports with PostGIS coordinates...');
  const citoyenUser = savedUsers['citoyen@example.ci'];
  const rivieraOrg = savedOrgs['Syndic Résidence Riviera Golf'];

  if (citoyenUser && rivieraOrg) {
    const existingReportsCount = await reportRepo.count();
    if (existingReportsCount === 0) {
      const demoReports = [
        {
          title: 'Fuite d\'eau sous le compteur principal Bâtiment C',
          description: 'Écoulement d\'eau continu sous la dalle du parking du Bâtiment C depuis 48h. Risque d\'infiltration sous les fondations.',
          category: CategoryCode.EAU_ASSAINISSEMENT,
          severity: ReportSeverity.HIGH,
          status: ReportStatus.ASSIGNED,
          location: `SRID=4326;POINT(-3.9870 5.3599)`,
          commune: 'Cocody',
          residenceName: 'Résidence Riviera Golf',
          addressDetails: 'Boulevard de France, Bâtiment C',
          userId: citoyenUser.id,
          assignedOrganizationId: rivieraOrg.id,
          slaDeadline: new Date(Date.now() + 24 * 3600 * 1000),
        },
        {
          title: 'Ascenseur en panne Bâtiment B (Étage 4 bloqué)',
          description: 'L\'ascenseur principal ne répond plus depuis ce matin 08h. Plusieurs résidents âgés ont des difficultés pour monter.',
          category: CategoryCode.GESTION_RESIDENCE,
          severity: ReportSeverity.CRITICAL,
          status: ReportStatus.IN_PROGRESS,
          location: `SRID=4326;POINT(-3.9875 5.3595)`,
          commune: 'Cocody',
          residenceName: 'Résidence Riviera Golf',
          addressDetails: 'Bâtiment B, Cage 1',
          userId: citoyenUser.id,
          assignedOrganizationId: rivieraOrg.id,
          slaDeadline: new Date(Date.now() + 4 * 3600 * 1000),
        },
        {
          title: 'Nid-de-poule dangereux à l\'entrée de la ruelle',
          description: 'Gros trou d\'environ 40 cm de diamètre provoquant des chocs sur les véhicules à l\'entrée de la rue.',
          category: CategoryCode.VOIRIE_CHAUSSEE,
          severity: ReportSeverity.MEDIUM,
          status: ReportStatus.VALIDATED,
          location: `SRID=4326;POINT(-3.9820 5.3048)`,
          commune: 'Marcory',
          residenceName: 'Zone 4C',
          addressDetails: 'Rue des Majorettes',
          userId: citoyenUser.id,
          slaDeadline: new Date(Date.now() + 72 * 3600 * 1000),
        },
      ];

      for (const rep of demoReports) {
        await reportRepo.save(reportRepo.create(rep as any));
      }
    }
  }

  console.log('==> Database seed completed successfully!');
  await AppDataSource.destroy();
}

runSeed().catch((err) => {
  console.error('Error during database seed:', err);
  process.exit(1);
});
