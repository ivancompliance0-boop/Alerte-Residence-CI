# Alerte Résidence CI 🇨🇮

Plateforme citoyenne et résidentielle ivoirienne de **signalement géolocalisé** des anomalies et dysfonctionnements (eau, électricité, voirie, gestion de résidence), dotée d'un fonctionnement **Offline-First (PWA)**, d'un back-office de **modération avec gestion des SLA**, d'un espace **syndics & organisations (tableaux de bord analytiques + export)** et de paiements **Mobile Money (Wave, Orange Money, MTN MoMo, Moov Money, Carte)**.

---

## 🚀 Fonctionnalités Clés

- **Fonctionnement Hors-Ligne (Offline-First)** : Création et consultation des signalements sans connexion internet (IndexedDB + Service Worker), synchronisation automatique et idempotente dès le retour du réseau.
- **Cartographie & Précision GPS** : Positionnement précis sur carte OpenStreetMap / Leaflet, recherche rapide par commune (Cocody, Plateau, Marcory, Yopougon, etc.).
- **Détection Automatique des Doublons** : Calcul spatial PostGIS (`ST_DWithin`) dans un rayon de 75 mètres sur 72h.
- **Moteur de Modération & SLA** : Cycle de vie complet (`submitted → triaging → validated → assigned → in_progress → resolved → closed`), escalade automatique en cas de dépassement de délai.
- **Tableaux de Bord & Analytics B2B** : Suivi des indicateurs clés (délais moyens, taux de résolution, conformité SLA) et exports CSV / JSON.
- **Paiements Locaux UEMOA** : Intégration CinetPay + simulateur sandbox pour la souscription immédiate aux formules Citoyen Premium, Syndic Résidence et Pro.

---

## 🛠️ Stack Technique

| Brique | Technologie |
| :--- | :--- |
| **Frontend Web & PWA** | Next.js 14 App Router, Tailwind CSS (Glassmorphism & Thème Sombre), Leaflet, `idb` |
| **Backend API** | NestJS 10, TypeORM, REST idempotente, Throttler, BullMQ / In-Process |
| **Base de Données & SIG** | PostgreSQL 16 + extension **PostGIS** |
| **Types & Schémas Partagés** | TypeScript, Zod, Machine à états partagée |
| **Paiements** | CinetPay (Wave CI, Orange Money, MTN MoMo, Moov Money, Cartes) + Simulateur Mock |
| **Stockage** | Supabase Storage (S3) / Disque local |

---

## 💻 Démarrage Rapide

Consultez le guide détaillé : **[docs/DEMARRAGE.md](./docs/DEMARRAGE.md)**.

```bash
# 1. Installer les dépendances
pnpm install

# 2. Configurer les variables d'environnement
cp .env.example .env

# 3. Démarrer l'infrastructure locale (PostgreSQL PostGIS, Redis, MinIO)
docker compose up -d

# 4. Compiler le paquet partagé
pnpm --filter @alerte-residence/shared build

# 5. Appliquer les migrations et le seed
pnpm --filter @alerte-residence/api migration:run
pnpm --filter @alerte-residence/api seed

# 6. Démarrer en développement
pnpm dev
```

---

## 📚 Documentation

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Choix d'architecture et structure
- [docs/DEMARRAGE.md](./docs/DEMARRAGE.md) — Guide d'installation et comptes de test
- [docs/DEPLOIEMENT.md](./docs/DEPLOIEMENT.md) — Déploiement cloud Supabase + Render + Vercel
- [docs/HORS-LIGNE.md](./docs/HORS-LIGNE.md) — Mécanique Offline-First et synchronisation
- [docs/PAIEMENT.md](./docs/PAIEMENT.md) — Passerelle CinetPay et simulateur
- [docs/SECURITE.md](./docs/SECURITE.md) — Sécurité, contrôle RBAC et journal d'audit
- [docs/ETAT-DAVANCEMENT.md](./docs/ETAT-DAVANCEMENT.md) — Suivi d'avancement
