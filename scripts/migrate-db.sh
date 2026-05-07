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

# Default: run both schema and seed
RUN_SCHEMA=true
RUN_SEED=true

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --schema-only)
      RUN_SEED=false
      shift
      ;;
    --seed-only)
      RUN_SCHEMA=false
      shift
      ;;
    --help|-h)
      echo "Usage: $0 [--schema-only|--seed-only]"
      echo "  --schema-only: Run only DDL migrations (schema.sql)"
      echo "  --seed-only:   Run only data seeding (seed.sql)"
      echo "  (default):     Run both schema and seed"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      echo "Use --help for usage information"
      exit 1
      ;;
  esac
done

echo "Running Supabase migrations against $DB_HOST"

# Run schema migrations
if [[ "$RUN_SCHEMA" == "true" ]]; then
  echo "→ Running schema migrations..."
  docker run --rm --network host \
    -v "$PWD":/app \
    -w /app \
    -e PGPASSWORD="$SUPABASE_DATABASE_PASSWORD" \
    postgres:alpine \
    psql "postgresql://postgres@$DB_HOST:5432/postgres?sslmode=require" -f /app/supabase/schema.sql
  echo "✓ Schema migrations completed"
fi

# Run data seeding
if [[ "$RUN_SEED" == "true" ]]; then
  echo "→ Running data seeding..."
  docker run --rm --network host \
    -v "$PWD":/app \
    -w /app \
    -e PGPASSWORD="$SUPABASE_DATABASE_PASSWORD" \
    postgres:alpine \
    psql "postgresql://postgres@$DB_HOST:5432/postgres?sslmode=require" -f /app/supabase/seed.sql
  echo "✓ Data seeding completed"
fi

echo "All migrations completed successfully!"
