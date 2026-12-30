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
| **5 — Paiement & Abonnements** | Passerelle Mobile Money (Wave, Orange, MTN, Moov) + carte, utilisée pour les abonnements Pro et les mises en avant (le séjour se règle entre voyageur et hôte) | ✅ Terminé |
| **6 — Identité visuelle & Bilinguisme** | Palette tropical rain / sunglow / coast red sur fond clair, police système, menu unifié, FR/EN sur les pages clés | ✅ Terminé |
| **7 — Grille tarifaire Pro & plafonds** | Offre départ gratuite (3 annonces) puis 3 formules payantes (Offre Pro, Argent, Golden), plafond croissant par formule, comptes agence avec n° d'agrément obligatoire | ✅ Terminé & Testé |
| **8 — Chat intégré** | Messagerie par réservation (polling REST), disponible à partir de Pro Argent côté hôte | ✅ Terminé & Testé |
| **9 — Rapport de suivi automatisé** | Génération hebdomadaire (`@Cron`) + à la demande, réservé aux comptes Pro Golden | ✅ Terminé & Testé |
| **10 — Équipe agence** | Rôles internes Manager / Membre, restrictions sur la création d'annonce et la facturation, réservé à partir de Pro Argent | ✅ Terminé & Testé |
| **11 — Contenus** | FAQ, formulaire de contact (persisté), pages CGU/confidentialité/mentions légales (brouillon à valider juridiquement) | ✅ Terminé |
| **12 — Documentation** | Architecture, Démarrage, Déploiement, Sécurité, Hors-ligne, Paiement, État d'avancement | ✅ Terminé |
| **13 — Déploiement en ligne** | Supabase (PostgreSQL+PostGIS) + Render (API) + Vercel (web) | ✅ Déployé |
| **14 — Mise en avant payante (boosts)** | Booster (5 000 FCFA/5j) et Booster Pro (10 000 FCFA/15j), tri prioritaire en recherche et à l'accueil, badge « En vedette » | ✅ Terminé & Testé |
| **15 — Notes de satisfaction modérées** | Notation 1-5 étoiles + commentaire sur un séjour terminé, invisible tant que non approuvée par un administrateur (`/admin/avis`) | ✅ Terminé & Testé |
| **16 — Déclaration de publication & e-mail** | Popup de déclaration de bonne foi obligatoire avant publication, e-mail de confirmation (pilote `console`/`smtp`), suppression/modification d'annonce par le propriétaire ou l'agence | ✅ Terminé & Testé |
| **17 — Réservation en mise en relation** | Demande de réservation sans paiement du séjour, acceptation/refus par l'hôte, échange des coordonnées voyageur ↔ hôte, notifications et e-mails, expiration des demandes sans réponse | ✅ Terminé & Testé |

---

## Parcours vérifiés de bout en bout (exécution réelle)

- Recherche publique d'annonces par commune/dates/voyageurs, avec exclusion des biens indisponibles sur la période.
- Inscription/connexion voyageur, propriétaire et agence (avec rejet si n° d'agrément absent pour une agence).
- Envoi d'une demande de réservation sans paiement, avec calcul du montant indicatif (nuitées × tarif + frais de ménage) et rejet si les dates sont déjà attribuées à une réservation confirmée.
- Mise en relation : la demande apparaît côté hôte avec les coordonnées du voyageur, le voyageur voit celles de l'hôte → l'hôte accepte (`confirmed`, les autres demandes sur la même période sont refusées) ou refuse (`rejected`) → passage en `completed` après le séjour.
- Plafond de publication : Offre départ gratuite (3 annonces) → rejet de la 4e → souscription Offre Pro (10 000 FCFA) → 5 annonces → rejet → upgrade Argent (25 000 FCFA) → tableau de bord débloqué → upgrade Golden (45 000 FCFA) → rapport de suivi généré.
- Chat intégré : échange bidirectionnel voyageur/propriétaire sur une réservation, une fois le propriétaire en formule Pro Argent ou supérieure.
- Équipe agence : Manager d'une agence Pro Argent crée un compte Membre (Staff), qui est bien rejeté sur la création d'annonce et la facturation mais peut gérer les réservations.
- Publication : refusée sans acceptation de la déclaration de bonne foi, acceptée avec `declarationAccepted=true` → e-mail de confirmation journalisé (mode `console`).
- Suppression d'annonce : bloquée si des réservations y sont rattachées, autorisée sinon.
- Mise en avant (Booster, paiement mock) → annonce marquée `isBoosted=true` → apparaît en tête des résultats de recherche et de l'accueil.
- Note de satisfaction déposée sur une réservation `completed` → invisible publiquement tant qu'un administrateur ne l'a pas approuvée → visible avec la moyenne correcte une fois approuvée.
- Build de production des 3 paquets (`shared`, `api`, `web`) sans erreur, 26 scénarios de test manuel + suites automatisées (vitest) passants, complétés par une suite de tests E2E réels contre l'API locale pour les fonctionnalités ci-dessus.

## Hors périmètre actuel (itérations suivantes)

Score de Confiance avancé, tarification saisonnière/promotions, packs photo professionnels, contenu juridique définitif des pages légales (validation par un professionnel), bilinguisme des pages internes (tableau de bord, mes annonces, équipe, modération avis), envoi SMTP réel testé en production (le pilote `NOTIFICATION_EMAIL_DRIVER=smtp` existe mais nécessite des identifiants fournisseur), messagerie en temps réel par WebSocket (le chat reste en polling REST), formulaire de modification d'annonce entièrement repensé (la page actuelle réutilise les champs de création).
