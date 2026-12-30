# Guide de Déploiement Cloud — Supabase + Render + Vercel

Topologie de déploiement en production pour **Alerte Résidence CI** :

```
Utilisateur ──HTTPS──> Vercel (apps/web, Next.js PWA)
                          │  NEXT_PUBLIC_API_BASE_URL
                          ▼
                        Render (apps/api, NestJS)  ──> Supabase PostgreSQL + PostGIS
                          │                         └─> Supabase Storage (S3)
                          └─(optionnel) Upstash Redis (BullMQ)
```

---

## 1. Base de Données Supabase (PostgreSQL + PostGIS)

1. Créer un projet Supabase (Région : *West EU (Paris)* ou *Central EU (Frankfurt)*).
2. Activer l'extension PostGIS dans l'éditeur SQL :
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```
3. Récupérer la chaîne de connexion (Mode Session port 5432) :
   `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`

---

## 2. Déploiement API sur Render

1. Créer un service via le blueprint `render.yaml`.
2. Configurer les variables d'environnement de production :
   - `DATABASE_URL` = chaîne Supabase
   - `DATABASE_SSL` = `true`
   - `STORAGE_DRIVER` = `s3` (clés S3 Supabase Storage)
   - `PAYMENT_DRIVER` = `cinetpay` ou `mock`
   - `ALLOW_MOCK_PAYMENTS_IN_PROD` = `false` (mettre `true` uniquement pour une démo : aucun encaissement réel)
   - `BACKOFFICE_ORIGIN` = URL de l'application d'administration (voir §4), pour CORS
3. **Ne jamais lancer le seed de démonstration en production** (il refuse de s'exécuter avec `NODE_ENV=production`).
   Créer le compte d'administration depuis le *Shell* Render :
   ```sh
   cd /app/apps/api
   BACKOFFICE_EMAIL=... BACKOFFICE_PASSWORD='12 caractères minimum' node dist/apps/api/src/database/seeds/create-admin.js
   ```
   La même commande réinitialise le mot de passe si le compte existe déjà.

---

## 3. Déploiement Frontend sur Vercel

1. Importer le dépôt sur Vercel.
2. Root Directory : `apps/web`.
3. Définir les variables :
   - `NEXT_PUBLIC_API_BASE_URL` = URL Render de l'API
   - `NEXT_PUBLIC_APP_NAME` = `Alerte Résidence CI`
   - `NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS` = `true` seulement pour une démo (boutons de comptes de démonstration sur la page de connexion)

---

## 4. Application d'administration (projet Vercel séparé)

L'administration est une application distincte (`apps/admin`), jamais liée depuis le site public.

1. Créer un **second** projet Vercel sur le même dépôt, Root Directory : `apps/admin`.
2. Variables : `NEXT_PUBLIC_API_BASE_URL` = URL Render de l'API ; `NEXT_PUBLIC_SITE_URL` = URL du site public (facultatif, affiche « Voir sur le site » sur chaque annonce).
3. Activer *Settings → Deployment Protection → Password Protection* (ou Vercel Authentication) : second verrou avant même la page de connexion.
4. Reporter l'URL obtenue dans `BACKOFFICE_ORIGIN` côté Render.

Écrans : vue d'ensemble (chiffres clés et éléments à traiter), utilisateurs (suspension), agences, annonces (retrait du site avec motif transmis à l'hôte, rétablissement), réservations, paiements, avis à valider, messages de contact (à traiter / traités). Sur téléphone, le menu passe en barre d'onglets en bas de l'écran.

L'application envoie `X-Robots-Tag: noindex`, un `robots.txt` qui interdit tout, et n'accepte que les comptes internes (`/auth/backoffice/login`) ; le site public les refuse.
