# Intégration Paiement Mobile Money & Abonnements

Alerte Résidence CI intègre les solutions de paiement par Mobile Money et carte bancaire les plus répandues en Côte d'Ivoire. Le paiement en ligne ne concerne que les propriétaires et agences. **Le séjour, lui, ne se paie pas sur la plateforme** : le voyageur envoie une demande de réservation, l'hôte l'accepte ou la refuse, chacun reçoit les coordonnées de l'autre et le séjour se règle directement entre eux.

La passerelle (`PaymentGateway`) sert deux usages, distingués par une colonne nullable sur `payments` :

- **Mise en avant d'une annonce** (`boostId`) : réglée par le propriétaire/l'agence, active le boost une fois le paiement validé.
- **Paiement d'abonnement SaaS** (`subscriptionId`) : réglé par le propriétaire/l'agence pour accéder aux fonctionnalités de gestion (voir `SubscriptionPlan`).

---

## 1. Passerelles et Opérateurs Supportés

- **Wave CI**
- **Orange Money CI**
- **MTN MoMo CI**
- **Moov Money CI**
- **Cartes Bancaires (Visa / Mastercard)**

---

## 2. Modes d'Exécution

1. **Mode Développement (`PAYMENT_DRIVER=mock`)** :
   - Simulateur de paiement intégré à la page de suivi (`/abonnement/retour?ref=…&mock=1`) : deux boutons « Accepter » / « Refuser » jouent la réponse de l'agrégateur.
   - Permet de tester la validation d'un abonnement ou d'une mise en avant sans débit réel.
   - Bloqué en production, sauf `ALLOW_MOCK_PAYMENTS_IN_PROD=true` (démonstration uniquement).
2. **Mode Production (`PAYMENT_DRIVER=cinetpay`)** :
   - Redirection vers le guichet de paiement sécurisé CinetPay.
   - Notification (webhook) vérifiée, puis état confirmé auprès de CinetPay avant toute activation (voir § 4).

---

## 3. Parcours d'un Paiement

1. **Choix** — dans l'Espace Pro (`/abonnement`), le moyen de paiement n'apparaît qu'au clic sur « Choisir » : un panneau s'ouvre avec la durée, le total, le moyen de paiement et le numéro Mobile Money. Même principe pour « Mettre en avant » une annonce.
2. **Création** — `POST /payments/checkout` (abonnement) ou `POST /properties/:id/boost` (mise en avant) crée le paiement à l'état `pending` et renvoie l'adresse du guichet.
3. **Guichet** — l'utilisateur paie chez l'agrégateur.
4. **Retour** — l'agrégateur renvoie le navigateur vers `GET|POST /payments/return?ref=…` (API), qui redirige (303) vers la page de suivi du site (`PAYMENT_RETURN_URL`). Ce retour n'active rien : il ne fait que ramener l'utilisateur.
5. **Notification** — l'agrégateur appelle `POST /payments/webhook/cinetpay` (`PAYMENT_NOTIFY_URL`). C'est elle, et elle seule, qui fait passer le paiement à `success` ou `failed` et active l'abonnement ou la mise en avant.
6. **Suivi** — la page `/abonnement/retour?ref=…` interroge `GET /payments/:reference` toutes les 3,5 secondes et affiche « En attente de confirmation », « Paiement confirmé » ou « Paiement refusé ». Si la notification tarde, le serveur interroge lui-même l'agrégateur (paiement en attente depuis plus de 10 secondes).
7. **Historique** — l'onglet « Paiements » de l'Espace Pro liste `GET /payments/me`.

| Route | Accès | Rôle |
| --- | --- | --- |
| `POST /payments/checkout` | connecté | crée le paiement d'un abonnement |
| `GET /payments/me` | connecté | historique de l'utilisateur (30 derniers) |
| `GET /payments/:reference` | connecté, propriétaire du paiement | état d'un paiement (404 pour tout autre compte) |
| `GET\|POST /payments/return` | public | retour du guichet → redirection vers le site |
| `POST /payments/webhook/cinetpay` | public, vérifié | notification de l'agrégateur |
| `POST /payments/mock/simulate` | mode `mock` uniquement | simulateur de développement |

---

## 4. Vérification de la Notification CinetPay

Une notification n'est prise en compte que si toutes ces conditions sont réunies :

1. l'en-tête `x-token` est présent et égal au HMAC SHA-256, calculé avec `CINETPAY_WEBHOOK_SECRET`, de la concaténation des champs signés (`CINETPAY_SIGNED_FIELDS` dans `cinetpay.gateway.ts`) — comparaison à temps constant ; sans clé secrète configurée, tout est refusé ;
2. `cpm_site_id` correspond à `CINETPAY_SITE_ID` ;
3. l'état réel de la transaction, redemandé à CinetPay (`/v2/payment/check`), est `ACCEPTED` — le contenu de la notification n'est jamais cru sur parole ;
4. le montant encaissé est égal au montant attendu (sinon le paiement est marqué `failed`).

Le traitement est idempotent : un paiement déjà confirmé n'est ni retraité ni rétrogradé si la notification est rejouée.

> **À valider avant la mise en production.** L'ordre des champs signés et le format des réponses de CinetPay ont été écrits sans accès à un compte marchand CinetPay ni relecture de sa documentation officielle. Ils doivent être vérifiés dans l'environnement de test CinetPay, avec de vraies clés, avant d'encaisser des paiements réels.
