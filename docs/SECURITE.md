# Sécurité & Protection des Données

Dispositifs de sécurité implémentés dans **Alerte Résidence CI** :

---

## 1. Contrôle d'Accès & Authentification

- **JWT Access + Refresh Token** : Jetons d'accès courts (15 min) et jetons d'actualisation à rotation hachés en BDD (`refresh_tokens`).
- **Protection Brute-Force** : Verrouillage temporaire du compte après 5 tentatives échouées consécutives.
- **Réinitialisation de mot de passe** : Jeton cryptographique à usage unique d'une durée de validité d'une heure.
- **Contrôle RBAC** : Rôles strictement cloisonnés (`traveler`, `owner`, `agency_staff`, `admin`) ; au sein d'une agence, un rôle interne (`manager`/`staff`) restreint en plus la création d'annonces et l'accès à la facturation aux seuls Managers.
- **Vérification de formule côté serveur** : `PlanService` (partagé entre modules) vérifie systématiquement, à chaque action sensible, que le plan actif de l'utilisateur ou de son organisation couvre la fonctionnalité demandée (plafond d'annonces, tableau de bord/export, chat intégré, rapport de suivi, équipe agence) — jamais une simple vérification côté client.

---

## 2. Journal d'Audit & Traçabilité

Toutes les actions sensibles (connexions, publication/modification d'annonces, changements de statut de réservation, paiements) sont consignées dans la table `audit_logs`.
