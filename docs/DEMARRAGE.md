# Guide de Démarrage — Alerte Résidence CI

Guide pour installer, configurer et lancer la plateforme en local.

---

## 1. Prérequis

- **Node.js ≥ 20.11** (LTS recommandée)
- **pnpm 9** (`corepack enable pnpm` ou `npm install -g pnpm`)
- **Docker & Docker Compose** (pour PostgreSQL+PostGIS, Redis et MinIO en local)

---

## 2. Installation Rapide

```bash
# 1. Cloner et installer les dépendances
pnpm install

# 2. Copier le fichier d'environnement
cp .env.example .env

# 3. Démarrer les services locaux (PostGIS, Redis, MinIO)
docker compose up -d

# 4. Compiler le paquet partagé
pnpm --filter @alerte-residence/shared build

# 5. Appliquer les migrations et le jeu de données de test
pnpm --filter @alerte-residence/api migration:run
pnpm --filter @alerte-residence/api seed

# 6. Lancer le frontend et l'API en parallèle
pnpm dev
```

L'application web est accessible sur : `http://localhost:3000`  
L'API backend est accessible sur : `http://localhost:3001` (`GET /health`)

---

## 3. Comptes de Démonstration (Mot de passe commun : `MotDePasse2026!`)

| E-mail | Rôle | Espace d'accès |
| :--- | :--- | :--- |
| `admin@alerte-residence.ci` | Administrateur | Métriques, tableaux de bord globaux |
| `agence@riviera-conciergerie.ci` | Agence / Conciergerie | Gestion des annonces et réservations de l'agence |
| `proprietaire@example.ci` | Propriétaire | Mes annonces, réservations reçues, tableau de bord |
| `voyageur@example.ci` | Voyageur | Recherche, réservation, mes réservations |

Le jeu de données de démonstration (`pnpm --filter @alerte-residence/api seed`) crée en plus 6 annonces publiées réparties sur plusieurs communes (Cocody, Plateau, Bingerville, Marcory, Koumassi, Grand-Bassam), utilisables immédiatement pour tester la recherche et la réservation. Chaque annonce de démonstration reçoit 3 à 6 vraies photos (Unsplash) ; relancer le seed remplace aussi l'ancienne photo unique des annonces de démonstration déjà créées, sans toucher aux annonces qui ont leurs propres photos.
