# Sécurité & Protection des Données

Dispositifs de sécurité implémentés dans **Alerte Résidence CI** :

---

## 1. Contrôle d'Accès & Authentification

- **JWT Access + Refresh Token** : Jetons d'accès courts (15 min) et jetons d'actualisation à rotation hachés en BDD (`refresh_tokens`).
- **Protection Brute-Force** : Verrouillage temporaire du compte après 5 tentatives échouées consécutives.
- **Réinitialisation de mot de passe** : Jeton cryptographique à usage unique d'une durée de validité d'une heure.
- **Contrôle RBAC** : Rôles strictement cloisonnés (`traveler`, `owner`, `agency_staff`, `admin`).
- **Vérification Entitlement Serveur** : `@UseGuards(EntitlementGuard)` vérifiant la validité de l'abonnement côté serveur.

---

## 2. Journal d'Audit & Traçabilité

Toutes les actions sensibles (connexions, publication/modification d'annonces, changements de statut de réservation, paiements) sont consignées dans la table `audit_logs`.
