# Sécurité & Protection des Données

Dispositifs de sécurité implémentés dans **Alerte Résidence CI** :

---

## 1. Contrôle d'Accès & Authentification

- **JWT Access + Refresh Token** : Jetons d'accès courts (15 min) et jetons d'actualisation à rotation hachés en BDD (`refresh_tokens`).
- **Protection Brute-Force** : Verrouillage temporaire du compte après 5 tentatives échouées consécutives.
- **Réinitialisation de mot de passe** : Jeton cryptographique à usage unique d'une durée de validité d'une heure.
- **Back-office strictement séparé** : l'administration est une application distincte (`apps/admin`), non indexée et non liée depuis le site public. Le site public ne contient aucune référence à l'administration ; sa connexion (`/auth/login`) refuse les comptes internes et celle du back-office (`/auth/backoffice/login`) refuse les comptes publics, avec le même message qu'un mauvais mot de passe. Le rôle interne n'est jamais attribuable à l'inscription : il se crée uniquement par le script `admin:create`.
- **Suspension de compte** : décidée depuis le back-office, elle bloque connexion, renouvellement de session et requêtes, et révoque les sessions en cours.
- **Retrait d'une annonce** : décidé depuis le back-office avec un motif obligatoire, transmis à l'hôte par notification. Tant que l'équipe ne l'a pas rétablie, l'hôte ne peut pas la republier lui-même. Suspensions, retraits et rétablissements sont inscrits au journal d'audit.
- **Paiements dans le back-office** : le numéro de téléphone utilisé pour payer n'est transmis que par ses 4 derniers chiffres.
- **Contrôle RBAC** : Rôles strictement cloisonnés (`traveler`, `owner`, `agency_staff`, `admin`) ; au sein d'une agence, un rôle interne (`manager`/`staff`) restreint en plus la création d'annonces et l'accès à la facturation aux seuls Managers.
- **Vérification de formule côté serveur** : `PlanService` (partagé entre modules) vérifie systématiquement, à chaque action sensible, que le plan actif de l'utilisateur ou de son organisation couvre la fonctionnalité demandée (plafond d'annonces, tableau de bord/export, chat intégré, rapport de suivi, équipe agence) — jamais une simple vérification côté client.

- **Droits sur une réservation liés à la réservation, pas au rôle** : seul l'hôte du bien (propriétaire ou membre de son agence) peut accepter, refuser ou terminer une réservation ; le voyageur, quel que soit le rôle de son compte, ne peut qu'annuler la sienne.
- **Demandes de réservation cohérentes** : uniquement sur une annonce publiée, à partir d'aujourd'hui, jamais sur un bien que l'on gère soi-même, et une seule demande en attente par voyageur, bien et période.
- **Calendrier non bloquable** : une demande en attente n'occupe pas les dates ; seule l'acceptation par l'hôte les attribue (sous verrou, pour exclure deux acceptations simultanées) et refuse les autres demandes sur la même période. Une demande sans réponse est clôturée après `BOOKING_REQUEST_EXPIRY_HOURS` heures (48 par défaut).
- **Coordonnées échangées au strict nécessaire** : le voyageur ne voit les coordonnées de l'hôte, et l'hôte celles du voyageur, que pour une demande en cours ou un séjour confirmé ou terminé auquel ils sont parties ; elles disparaissent après un refus ou une annulation.
- **Aucun encaissement de séjour** : le séjour se règle entre le voyageur et l'hôte. Le paiement en ligne ne concerne que les abonnements et les mises en avant.
- **Envoi de fichiers** : réservé aux comptes propriétaire/agence authentifiés ; l'extension enregistrée découle du type de fichier autorisé (jamais du nom fourni) et les fichiers sont servis avec `X-Content-Type-Options: nosniff`.
- **Fiche publique d'agence** : limitée au nom, au secteur, à la commune et à l'e-mail de contact ; téléphone, n° d'agrément et formule d'abonnement ne sont visibles que du back-office.

---

## 2. Journal d'Audit & Traçabilité

Toutes les actions sensibles (connexions, publication/modification d'annonces, changements de statut de réservation, paiements) sont consignées dans la table `audit_logs`.
