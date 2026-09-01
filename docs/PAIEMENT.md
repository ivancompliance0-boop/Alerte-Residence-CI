# Intégration Paiement Mobile Money & Abonnements

Alerte Résidence CI intègre les solutions de paiement par Mobile Money et carte bancaire les plus répandues en Côte d'Ivoire.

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
   - Simulateur de paiement intégré dans l'interface web (`/abonnement/retour?mock=1`).
   - Permet de tester immédiatement le parcours de validation d'abonnement sans débit réel.
2. **Mode Production (`PAYMENT_DRIVER=cinetpay`)** :
   - Redirection vers le guichet de paiement sécurisé CinetPay.
   - Webhook signé avec vérification HMAC SHA-256 (`x-token`).
   - Activation immédiate des droits d'accès après confirmation.
