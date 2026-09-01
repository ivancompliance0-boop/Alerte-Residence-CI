#!/bin/sh
set -e

echo "==> Running database migrations..."
node ./node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js || true

echo "==> Starting API server..."
node dist/main.js
