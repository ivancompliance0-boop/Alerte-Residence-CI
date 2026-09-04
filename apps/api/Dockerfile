FROM node:20-alpine
RUN npm install -g pnpm@9.15.0

WORKDIR /app

# 1. Copier la configuration du monorepo et les packages
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

# 2. Installer toutes les dépendances avec pnpm
RUN pnpm install --frozen-lockfile

# 3. Copier le code source
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# 4. Compiler le paquet partagé et l'API
RUN pnpm --filter @alerte-residence/shared build
RUN pnpm --filter @alerte-residence/api build

# 5. Préparer le script de démarrage
COPY apps/api/scripts/start.sh ./apps/api/scripts/start.sh
RUN chmod +x ./apps/api/scripts/start.sh

ENV NODE_ENV=production
EXPOSE 10000

CMD ["sh", "./apps/api/scripts/start.sh"]
