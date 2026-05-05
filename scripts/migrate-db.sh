#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-}"
SUPABASE_DATABASE_PASSWORD="${SUPABASE_DATABASE_PASSWORD:-}"

if [ -f .env ]; then
  NEXT_PUBLIC_SUPABASE_URL="$(grep -E '^NEXT_PUBLIC_SUPABASE_URL=' .env | tail -n1 | cut -d'=' -f2-)"
  SUPABASE_DATABASE_PASSWORD="$(grep -E '^SUPABASE_DATABASE_PASSWORD=' .env | tail -n1 | cut -d'=' -f2-)"
fi

: "${NEXT_PUBLIC_SUPABASE_URL:?The env variable NEXT_PUBLIC_SUPABASE_URL is required.}"
: "${SUPABASE_DATABASE_PASSWORD:?The env variable SUPABASE_DATABASE_PASSWORD is required.}"

DB_HOST="${NEXT_PUBLIC_SUPABASE_URL#https://}"
DB_HOST="${DB_HOST%/}"

if [[ "$DB_HOST" == *.supabase.co ]] && [[ "$DB_HOST" != db.* ]]; then
  DB_HOST="db.$DB_HOST"
fi

echo "Running Supabase schema migration against $DB_HOST"

docker run --rm --network host \
  -v "$PWD":/app \
  -w /app \
  -e PGPASSWORD="$SUPABASE_DATABASE_PASSWORD" \
  postgres:alpine \
  psql "postgresql://postgres@$DB_HOST:5432/postgres?sslmode=require" -f /app/supabase/schema.sql
