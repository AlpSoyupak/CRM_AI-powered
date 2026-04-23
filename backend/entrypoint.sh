#!/bin/sh
set -e

echo "Pushing database schema..."
npx prisma db push --accept-data-loss

echo "Seeding database (first run only)..."
node dist/seed.js || true

echo "Starting server..."
exec node dist/index.js
