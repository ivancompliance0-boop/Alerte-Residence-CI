# État d'Avancement — Alerte Résidence CI

Suivi de réalisation de la plateforme Alerte Résidence CI, marketplace de réservation de résidences meublées en Côte d'Ivoire.

---

## Tableau de Bord d'Implémentation

| Étape | Composant | Statut |
| :--- | :--- | :--- |
| **0 — Cadrage & Socle Monorepo** | Monorepo pnpm, TypeScript, Docker Compose (PostGIS, Redis, MinIO), variables d'env | ✅ Terminé |
| **1 — Paquet Partagé (`@alerte-residence/shared`)** | Énumérations (rôles, types de bien, statuts réservation), machine à états réservation, schémas Zod, utilitaires géo | ✅ Terminé & Testé |
| **2 — Backend API (`apps/api`)** | NestJS, TypeORM, PostGIS, Auth JWT, modules Annonces (`properties`) et Réservations (`bookings`), CinetPay/mock | ✅ Terminé & Testé |
| **3 — Frontend Web (`apps/web`)** | Next.js 14, recherche par commune/dates, fiche annonce, réservation, PWA (app shell + page de secours hors-ligne) | ✅ Terminé & Testé |
| **4 — Espace Propriétaire/Agence** | Création d'annonce multi-étapes, publication, suivi des réservations reçues, tableau de bord (occupation, revenus, export CSV/JSON) | ✅ Terminé |
| **5 — Paiement & Abonnements** | Passerelle Mobile Money (Wave, Orange, MTN, Moov) + carte, réutilisée pour paiement de séjour et abonnements SaaS propriétaire | ✅ Terminé |
| **6 — Documentation** | Architecture, Démarrage, Déploiement, Sécurité, Hors-ligne, Paiement | ✅ Terminé |

---

## Parcours vérifiés de bout en bout (exécution réelle, base PostgreSQL+PostGIS locale)

- Recherche publique d'annonces par commune/dates/voyageurs, avec exclusion des biens indisponibles sur la période.
- Inscription/connexion voyageur, création d'une réservation avec calcul correct du montant (nuitées × tarif + frais de ménage).
- Rejet d'une réservation en cas de chevauchement de dates sur le même bien.
- Paiement (mode mock) → passage automatique de la réservation en `confirmed` → visibilité côté propriétaire → passage en `completed`.
- Tableau de bord propriétaire reflétant correctement le nombre de réservations, le taux d'occupation et les revenus encaissés.

## Hors périmètre actuel (itérations suivantes)

Avis/notations voyageurs, Score de Confiance avancé, tarification saisonnière/promotions, offres B2B négociées, packs photo professionnels, rôles multi-utilisateurs fins par équipe d'agence, notifications e-mail/SMS réelles (actuellement `NOTIFICATION_DRIVER=console`), déploiement en ligne (Supabase/Render/Vercel — voir [docs/DEPLOIEMENT.md](./DEPLOIEMENT.md)).
