#!/bin/bash
# ============================================================
# BOUTIQUE BYASHARA — Production Deployment Script
# Usage: bash scripts/deploy.sh
# ============================================================

set -e

APP_DIR="/var/www/byashara"

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║     BOUTIQUE BYASHARA — Deploy Script       ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# Go to app directory
cd $APP_DIR

echo "▶ Pulling latest code..."
git pull origin main

echo "▶ Installing dependencies..."
npm install --production=false

echo "▶ Generating Prisma client..."
npx prisma generate

echo "▶ Syncing database schema..."
npx prisma db push

echo "▶ Building Next.js application..."
npm run build

echo "▶ Restarting app..."
pm2 restart byashara

echo ""
echo "✅ Deployment complete!"
echo "🌐 App running on port 3020"
echo ""
