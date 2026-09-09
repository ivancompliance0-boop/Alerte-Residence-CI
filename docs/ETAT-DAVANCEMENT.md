# État d'Avancement — Alerte Résidence CI

Suivi de réalisation de la plateforme Alerte Résidence, marketplace de réservation de résidences meublées en Côte d'Ivoire.

---

## Tableau de Bord d'Implémentation

| Étape | Composant | Statut |
| :--- | :--- | :--- |
| **0 — Cadrage & Socle Monorepo** | Monorepo pnpm, TypeScript, Docker Compose (PostGIS, Redis, MinIO), variables d'env | ✅ Terminé |
| **1 — Paquet Partagé (`@alerte-residence/shared`)** | Énumérations (rôles, types de bien, statuts réservation, formules Pro), machine à états réservation, schémas Zod, utilitaires géo | ✅ Terminé & Testé |
| **2 — Backend API (`apps/api`)** | NestJS, TypeORM, PostGIS, Auth JWT, modules Annonces (`properties`) et Réservations (`bookings`), CinetPay/mock | ✅ Terminé & Testé |
| **3 — Frontend Web (`apps/web`)** | Next.js 14, recherche par commune/dates, fiche annonce, réservation, PWA (app shell + page de secours hors-ligne) | ✅ Terminé & Testé |
| **4 — Espace Propriétaire/Agence** | Création d'annonce multi-étapes, publication, suivi des réservations reçues, tableau de bord (occupation, revenus, export CSV/JSON) | ✅ Terminé |
| **5 — Paiement & Abonnements** | Passerelle Mobile Money (Wave, Orange, MTN, Moov) + carte, réutilisée pour paiement de séjour et abonnements Pro | ✅ Terminé |
| **6 — Identité visuelle & Bilinguisme** | Palette tropical rain / sunglow / coast red sur fond clair, police système, menu unifié, FR/EN sur les pages clés | ✅ Terminé |
| **7 — Grille tarifaire Pro & plafonds** | 4 formules (Basic 1/2, Argent, Golden), 1 annonce gratuite puis plafond par formule, comptes agence avec n° d'agrément obligatoire | ✅ Terminé & Testé |
| **8 — Chat intégré** | Messagerie par réservation (polling REST), disponible à partir de Pro Argent côté hôte | ✅ Terminé & Testé |
| **9 — Rapport de suivi automatisé** | Génération hebdomadaire (`@Cron`) + à la demande, réservé aux comptes Pro Golden | ✅ Terminé & Testé |
| **10 — Équipe agence** | Rôles internes Manager / Membre, restrictions sur la création d'annonce et la facturation, réservé à partir de Pro Argent | ✅ Terminé & Testé |
| **11 — Contenus** | FAQ, formulaire de contact (persisté), pages CGU/confidentialité/mentions légales (brouillon à valider juridiquement) | ✅ Terminé |
| **12 — Documentation** | Architecture, Démarrage, Déploiement, Sécurité, Hors-ligne, Paiement, État d'avancement | ✅ Terminé |
| **13 — Déploiement en ligne** | Supabase (PostgreSQL+PostGIS) + Render (API) + Vercel (web) | ✅ Déployé |

---

## Parcours vérifiés de bout en bout (exécution réelle)

- Recherche publique d'annonces par commune/dates/voyageurs, avec exclusion des biens indisponibles sur la période.
- Inscription/connexion voyageur, propriétaire et agence (avec rejet si n° d'agrément absent pour une agence).
- Création d'une réservation avec calcul correct du montant (nuitées × tarif + frais de ménage), rejet en cas de chevauchement.
- Paiement (mode mock) → passage automatique de la réservation en `confirmed` → visibilité côté propriétaire → passage en `completed`.
- Plafond de publication : 1 annonce gratuite → rejet → souscription Basic 2 (10 000 FCFA) → 5 annonces → rejet → upgrade Argent (25 000 FCFA) → tableau de bord débloqué → upgrade Golden (45 000 FCFA) → rapport de suivi généré.
- Chat intégré : échange bidirectionnel voyageur/propriétaire sur une réservation, une fois le propriétaire en formule Pro Argent ou supérieure.
- Équipe agence : Manager d'une agence Pro Argent crée un compte Membre (Staff), qui est bien rejeté sur la création d'annonce et la facturation mais peut gérer les réservations.
- Build de production des 3 paquets (`shared`, `api`, `web`) sans erreur, 26 scénarios de test manuel + suites automatisées (vitest) passants.

## Hors périmètre actuel (itérations suivantes)

Avis/notations voyageurs, Score de Confiance avancé, tarification saisonnière/promotions, packs photo professionnels, contenu juridique définitif des pages légales (validation par un professionnel), bilinguisme des pages internes (tableau de bord, mes annonces, équipe), envoi réel d'e-mails/SMS (`NOTIFICATION_DRIVER=console`), messagerie en temps réel par WebSocket (le chat reste en polling REST).
