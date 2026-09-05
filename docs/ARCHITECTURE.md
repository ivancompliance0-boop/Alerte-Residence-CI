# Architecture — Alerte Résidence CI

Architecture technique complète de la plateforme **Alerte Résidence CI**.

---

## 1. Monorepo & Découpage

```
Alerte Résidence CI/
├── apps/
│   ├── api/          # NestJS 10 — REST idempotente, TypeORM, PostGIS, BullMQ/In-process
│   └── web/          # Next.js 14 App Router — PWA offline-first, Leaflet, Tailwind CSS
├── packages/
│   └── shared/       # DTOs Zod, énumérations, machine à états, utilitaires géo
├── docs/             # Documentation d'architecture, déploiement, sécurité
├── docker-compose.yml# PostgreSQL 16 + PostGIS, Redis, MinIO (S3) local
└── render.yaml       # Blueprint de déploiement cloud Render
```

---

## 2. API Backend (`apps/api`)

- **Idempotence stricte** : Intercepteur `@Idempotent()` + table `idempotency_keys` garantissant qu'aucun rejeu réseau (double clic, retry client) ne crée de réservation en double.
- **Base de données & SIG** : PostgreSQL 16 + extension **PostGIS**. Colonne `properties.location geometry(Point,4326)` avec index **GiST** pour la recherche par zone géographique (bbox).
- **Sécurité & Authentification** : JWT Access + Refresh token haché à rotation en BDD, verrouillage de compte après 5 tentatives échouées, Throttler / Rate-limiting, réinitialisation de mot de passe sécurisée par jeton signé à usage unique.
- **Stockage des Photos d'Annonces** : Interface `StorageProvider` (S3/MinIO compatible Supabase Storage avec URLs signées + fallback disque local pour le dev).
- **Passerelle de Paiement** : Interface `PaymentGateway` supportant **CinetPay** (Wave, Orange Money, MTN MoMo, Moov Money, Visa/Mastercard) et `MockGateway` avec simulateur interactif — réutilisée pour les paiements de réservation (séjour) et d'abonnement SaaS propriétaire.
- **Moteur de Réservation** : Détection de chevauchement de dates par bien (sous-requête sur les statuts `pending_payment`/`confirmed`), calcul du prix à la réservation (nuitées × tarif + frais de ménage figés au moment de la réservation), et machine à états `pending_payment → confirmed/cancelled → completed`.

---

## 3. Frontend PWA (`apps/web`)

- **PWA** : Service Worker (`sw.js`) pour le pré-cache de la coquille applicative et une page de secours `/hors-ligne` en cas de perte de connexion. La recherche, la réservation et le paiement nécessitant une disponibilité et un tarif à jour, ils ne sont pas mis en file d'attente hors-ligne — voir [docs/HORS-LIGNE.md](./HORS-LIGNE.md).
- **Cartographie** : `react-leaflet` et tuiles OpenStreetMap avec géolocalisation GPS instantanée.
- **Expérience Utilisateur & Design System** : Interface moderne en verres translucides (*glassmorphism*), palette aux couleurs de la Côte d'Ivoire (Émeraude, Ambre, Ardoise), thème sombre et clair, responsive mobile-first.
