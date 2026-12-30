# Alerte Résidence 🇨🇮

> **« Alerte Résidence, trouvez, comparez et réservez en toute confiance votre séjour idéal. »**

Plateforme en ligne et solution SaaS basée à Abidjan, dédiée à la **centralisation, à la comparaison, à la réservation vérifiée et à la gestion opérationnelle des résidences meublées** en Côte d'Ivoire.

---

## 🎯 Vision & Proposition de Valeur

Alerte Résidence 360 combine une double offre de valeur :

1. **Place de Marché Grand Public & B2B (Voyageurs & Résidents)** :
   - Recherche intuitive par ville et commune (Cocody, Marcory, Plateau, Yopougon, Assinie, Grand-Bassam, etc.).
   - Filtrage en temps réel selon les dates d'arrivée/départ, le budget et les équipements.
   - **Disponibilité vérifiée**, tarification claire sans frais cachés, photos certifiées et **Score de Confiance**.
   - **Mise en relation directe** : le voyageur envoie une demande de réservation sans paiement en ligne, l'hôte l'accepte ou la refuse, chacun reçoit les coordonnées de l'autre et le séjour se règle directement entre eux.

2. **Espace SaaS pour Propriétaires, Gérants & Conciergeries** :
   - Tableau de bord centralisé pour piloter les annonces, calendriers et plannings.
   - Gestion dynamique des tarifs, remises et promotions saisonnières.
   - Suivi opérationnel du calendrier de disponibilité et des périodes de maintenance des biens.
   - Gestion financière complète : suivi des revenus, encaissements et taux d'occupation.
   - Gestion multi-utilisateurs et rôles d'équipe pour les gestionnaires professionnels.

---

## 👥 Publics Cibles & Segments de Marché

- **Voyageurs d'affaires & Cadres en mission (20%)** : Séjours courts, confort, Wi-Fi haut débit, proximité professionnelle et réservation rapide.
- **Résidents en mobilité temporaire & Transition (50%)** : Séjours de quelques jours à quelques semaines, commodités complètes et flexibilité.
- **Touristes de loisir, Familles & Diaspora (30%)** : Espaces spacieux, cuisine équipée, sécurité, transparence tarifaire et réservation à distance.
- **Propriétaires & Gestionnaires Immobiliers** : Optimisation du taux d'occupation, digitalisation de la gestion et récurrence des revenus.

---

## 💎 Modèle Économique — Abonnements Pro

Publier jusqu'à 3 annonces est gratuit (**Offre départ**) ; au-delà, un abonnement Pro actif est requis, avec un plafond d'annonces croissant selon la formule (voir [docs/DEMARRAGE.md](./docs/DEMARRAGE.md) pour la grille détaillée) :

| Formule | Prix / mois | Annonces | Avantages clés |
| :--- | :--- | :--- | :--- |
| **Offre départ** | Gratuit | 3 | Demandes de réservation, contact direct avec les voyageurs |
| **Offre Pro** | 10 000 FCFA | 5 | + Gestion des disponibilités |
| **Pro Argent** | 25 000 FCFA | 15 | + Chat intégré, tableau de bord, export CSV, gestion d'équipe agence |
| **Pro Golden** | 45 000 FCFA | 30 | + Gestion multi-propriétaires, rapport de suivi automatisé hebdomadaire |

Remises sur engagement long : -10 % à partir de 6 mois, -20 % à partir de 12 mois.

Une annonce peut en plus être **mise en avant** temporairement, indépendamment de la formule d'abonnement :

| Boost | Prix | Durée de mise en avant |
| :--- | :--- | :--- |
| **Booster** | 5 000 FCFA | 5 jours |
| **Booster Pro** | 10 000 FCFA | 15 jours |

---

## ✅ Confiance & Modération

- **Déclaration de bonne foi** obligatoire (case à cocher) avant toute publication d'annonce, avec notification e-mail de confirmation au propriétaire/à l'agence.
- **Notes de satisfaction** (1 à 5 étoiles + commentaire) déposées par les voyageurs sur un séjour terminé, affichées publiquement sur la fiche du bien uniquement après **modération par l'administrateur** (`/admin/avis`).
- Le propriétaire ou l'agence peut **modifier** ou **supprimer** ses annonces à tout moment (la suppression est bloquée tant que des réservations y sont rattachées, afin de préserver l'historique).

---

## 🛠️ Stack Technique

| Brique | Technologie | Rôle |
| :--- | :--- | :--- |
| **Frontend Web & PWA** | Next.js 14 App Router, Tailwind CSS, Leaflet, IndexedDB `idb` | Marketplace fluide, PWA Offline-First, réservation mobile |
| **Backend API** | NestJS 10, TypeORM, REST Idempotente (`@Idempotent`), BullMQ | Demandes de réservation, gestion de disponibilité, abonnements |
| **Base de Données & SIG** | PostgreSQL 16 + extension **PostGIS** | Index spatial GiST, géocodage et calculs de proximité |
| **Paiements Locaux** | CinetPay (Wave, Orange, MTN, Moov, Visa/Mastercard) + Sandbox | Paiement des abonnements et mises en avant (le séjour se règle entre voyageur et hôte) |
| **Stockage Médias** | Supabase Storage (S3) / Stockage local | Fiches photos haute résolution et attestations |

---

## 💻 Démarrage Rapide

Consultez le guide complet : **[docs/DEMARRAGE.md](./docs/DEMARRAGE.md)**.

```bash
# 1. Installer les dépendances
pnpm install

# 2. Configurer les variables d'environnement
cp .env.example .env

# 3. Démarrer les services locaux (PostGIS, Redis, MinIO)
docker compose up -d

# 4. Lancer le frontend et l'API
pnpm dev
```

- **Application Web** : `http://localhost:3000`
- **Backend API** : `http://localhost:3001` (`/health`)

---

## 📚 Documentation

- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Architecture logicielle et flux de données
- [docs/DEMARRAGE.md](./docs/DEMARRAGE.md) — Guide d'installation et comptes de test
- [docs/DEPLOIEMENT.md](./docs/DEPLOIEMENT.md) — Déploiement cloud Vercel + Render + Supabase
- [docs/HORS-LIGNE.md](./docs/HORS-LIGNE.md) — Fonctionnement Offline-First & PWA
- [docs/PAIEMENT.md](./docs/PAIEMENT.md) — Passerelle Mobile Money CinetPay
- [docs/SECURITE.md](./docs/SECURITE.md) — Sécurité, RBAC et audit
- [docs/ETAT-DAVANCEMENT.md](./docs/ETAT-DAVANCEMENT.md) — État d'avancement détaillé

---

**Projet initié et piloté par Serge Hermann KOUASSI**  
*Contact : sergeivankouassi@gmail.com | 01 02 00 05 67*
