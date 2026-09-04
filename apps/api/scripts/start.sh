#!/bin/sh
set -e

echo "==> Starting Alerte Residence 360 API on Render..."

if [ -f "/app/apps/api/dist/apps/api/src/main.js" ]; then
    ENTRY="/app/apps/api/dist/apps/api/src/main.js"
elif [ -f "/app/apps/api/dist/src/main.js" ]; then
    ENTRY="/app/apps/api/dist/src/main.js"
elif [ -f "/app/apps/api/dist/main.js" ]; then
    ENTRY="/app/apps/api/dist/main.js"
elif [ -f "/app/dist/main.js" ]; then
    ENTRY="/app/dist/main.js"
else
    ENTRY=$(find /app/apps/api/dist -name "main.js" 2>/dev/null | head -n 1)
fi

echo "==> Launching API server from: $ENTRY"
cd /app
exec node "$ENTRY"
