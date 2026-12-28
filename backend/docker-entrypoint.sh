#!/bin/sh
set -e

echo "Applying Prisma migrations..."
npx prisma migrate deploy

echo "Ensuring initial seed data exists..."
npx ts-node --transpile-only --compiler-options '{"module":"commonjs","moduleResolution":"node"}' prisma/seed.ts

echo "Starting AgroCommand NestJS API..."
exec node dist/main.js
