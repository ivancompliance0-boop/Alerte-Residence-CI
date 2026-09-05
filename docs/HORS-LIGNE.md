# Fonctionnement Hors-Ligne (PWA)

Alerte Résidence CI est une PWA installable, avec une gestion simple et honnête de la perte de connexion : pas de file d'attente hors-ligne pour la réservation, car la disponibilité, le tarif et le paiement d'un séjour ne peuvent être garantis sans connexion au serveur.

---

## 1. Principes Techniques

1. **Service Worker (`public/sw.js`)** :
   - Stratégie *network-first* : chaque page visitée avec succès est mise en cache (coquille applicative + dernières pages consultées).
   - En cas d'échec réseau sur une requête `GET` de navigation, la page en cache est servie si elle existe, sinon la page de secours `/hors-ligne` s'affiche.
   - Les requêtes vers l'API (`/api/*`) et les requêtes non-`GET` (création de réservation, paiement, etc.) ne sont **pas** interceptées par le Service Worker : elles échouent normalement si le réseau est indisponible, avec un message d'erreur explicite côté interface.
2. **Page `/hors-ligne`** : écran de secours proposant de réessayer la connexion ou de revenir à l'accueil.
3. **Idempotence côté serveur** : l'intercepteur `@Idempotent()` et la table `idempotency_keys` protègent contre les doubles soumissions réseau (double clic, retry du navigateur) lors de la création d'une réservation — mais la requête doit malgré tout atteindre le serveur pour aboutir.

---

## 2. Ce qui n'est plus hors-ligne

Les premières itérations du socle technique du projet prévoyaient une file d'attente sortante (*outbox*) via IndexedDB pour permettre de préparer des actions sans réseau et de les rejouer au retour de la connexion. Ce mécanisme a été retiré : une réservation implique une vérification de disponibilité et un paiement qui n'ont de sens qu'en ligne, contrairement à un signalement qui pouvait être différé. La PWA reste installable et fonctionne hors-ligne pour la consultation des pages déjà visitées, mais toute action de réservation nécessite une connexion active.
