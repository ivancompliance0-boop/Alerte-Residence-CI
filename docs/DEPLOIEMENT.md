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

---

## 3. Déploiement Frontend sur Vercel

1. Importer le dépôt sur Vercel.
2. Root Directory : `apps/web`.
3. Définir les variables :
   - `NEXT_PUBLIC_API_BASE_URL` = URL Render de l'API
   - `NEXT_PUBLIC_APP_NAME` = `Alerte Résidence CI`
