# Sécurité & Protection des Données

Dispositifs de sécurité implémentés dans **Alerte Résidence CI** :

---

## 1. Contrôle d'Accès & Authentification

- **JWT Access + Refresh Token** : Jetons d'accès courts (15 min) et jetons d'actualisation à rotation hachés en BDD (`refresh_tokens`).
- **Protection Brute-Force** : Verrouillage temporaire du compte après 5 tentatives échouées consécutives.
- **Réinitialisation de mot de passe** : Jeton cryptographique à usage unique d'une durée de validité d'une heure.
- **Back-office strictement séparé** : l'administration est une application distincte (`apps/admin`), non indexée et non liée depuis le site public. Le site public ne contient aucune référence à l'administration ; sa connexion (`/auth/login`) refuse les comptes internes et celle du back-office (`/auth/backoffice/login`) refuse les comptes publics, avec le même message qu'un mauvais mot de passe. Le rôle interne n'est jamais attribuable à l'inscription : il se crée uniquement par le script `admin:create`.
- **Suspension de compte** : décidée depuis le back-office, elle bloque connexion, renouvellement de session et requêtes, et révoque les sessions en cours.
- **Contrôle RBAC** : Rôles strictement cloisonnés (`traveler`, `owner`, `agency_staff`, `admin`) ; au sein d'une agence, un rôle interne (`manager`/`staff`) restreint en plus la création d'annonces et l'accès à la facturation aux seuls Managers.
- **Vérification de formule côté serveur** : `PlanService` (partagé entre modules) vérifie systématiquement, à chaque action sensible, que le plan actif de l'utilisateur ou de son organisation couvre la fonctionnalité demandée (plafond d'annonces, tableau de bord/export, chat intégré, rapport de suivi, équipe agence) — jamais une simple vérification côté client.

---

## 2. Journal d'Audit & Traçabilité

Toutes les actions sensibles (connexions, publication/modification d'annonces, changements de statut de réservation, paiements) sont consignées dans la table `audit_logs`.
