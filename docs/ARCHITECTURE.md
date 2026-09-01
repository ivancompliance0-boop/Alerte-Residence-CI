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

- **Idempotence stricte** : Intercepteur `@Idempotent()` + table `idempotency_keys` garantissant qu'aucun rejeu réseau ou synchronisation différée ne crée de doublon.
- **Base de données & SIG** : PostgreSQL 16 + extension **PostGIS**. Colonne `reports.location geometry(Point,4326)` avec index **GiST**. Détection automatique de doublon via `ST_DWithin` (rayon 75 m, fenêtre 72 h).
- **Sécurité & Authentification** : JWT Access + Refresh token haché à rotation en BDD, verrouillage de compte après 5 tentatives échouées, Throttler / Rate-limiting, réinitialisation de mot de passe sécurisée par jeton signé à usage unique.
- **Stockage Pièces Jointes** : Interface `StorageProvider` (S3/MinIO compatible Supabase Storage avec URLs signées + fallback disque local pour le dev).
- **Passerelle de Paiement** : Interface `PaymentGateway` supportant **CinetPay** (Wave, Orange Money, MTN MoMo, Moov Money, Visa/Mastercard) et `MockGateway` avec simulateur interactif.
- **Moteur SLA & Escalade** : Service de surveillance des délais de traitement selon la gravité (alertes critiques prioritaires), escalade automatique et relances.

---

## 3. Frontend PWA (`apps/web`)

- **PWA & Offline-First** : Service Worker (`sw.js`) pour le pré-cache de la coquille applicative, et **IndexedDB** (`idb`) pour la file d'attente sortante (*outbox*).
- **Cartographie** : `react-leaflet` et tuiles OpenStreetMap avec géolocalisation GPS instantanée.
- **Expérience Utilisateur & Design System** : Interface moderne en verres translucides (*glassmorphism*), palette aux couleurs de la Côte d'Ivoire (Émeraude, Ambre, Ardoise), thème sombre et clair, responsive mobile-first.
