# Fonctionnement Hors-Ligne (Offline-First)

Alerte Résidence CI intègre dès sa conception une architecture **Offline-First** complète :

---

## 1. Principes Techniques

1. **Service Worker (`public/sw.js`)** :
   - Mise en cache de l'app shell et des pages visitées.
   - Page de secours automatique `/hors-ligne` si aucune connexion réseau n'est disponible.
2. **IndexedDB (`idb`) & File d'attente sortante (Outbox)** :
   - Lorsqu'un utilisateur dépose un signalement sans réseau, celui-ci est stocké dans l'object store `outbox` du navigateur.
   - Les photos capturées sont compressées côté client et encodées localement.
   - Un identifiant unique **UUID v4 (`clientId`)** est généré côté client.
3. **Synchronisation Idempotente Automatique** :
   - Dès la détection du retour du réseau (`window.addEventListener('online')`), la file sortante est dépilée.
   - L'API NestJS utilise l'intercepteur `@Idempotent()` et la table `idempotency_keys` : tout rejeu réseau retransmet la même réponse sans créer de doublon.
