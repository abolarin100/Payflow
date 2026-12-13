#!/usr/bin/env bash
# Task 1 prep (macOS). Local Postgres via Homebrew, no Docker Desktop, no Postman, no Azure DevOps.
# Needs: Homebrew, Node 26, git. Quit Docker Desktop first so port 5432 is free.
set -euo pipefail
cd "$(dirname "$0")/payflow-webhook-service"

command -v brew >/dev/null || { echo "Install Homebrew first: https://brew.sh"; exit 1; }
command -v node >/dev/null || { echo "Install Node.js 26 LTS first"; exit 1; }

# Use the newest Postgres formula available (the code needs nothing version-specific).
PG=""
for v in 19 18 17; do
  if brew info --formula "postgresql@$v" >/dev/null 2>&1; then PG="postgresql@$v"; break; fi
done
[ -n "$PG" ] || { echo "No postgresql@19/18/17 formula found in Homebrew"; exit 1; }
echo "Using $PG"
brew list --formula "$PG" >/dev/null 2>&1 || brew install "$PG"
export PATH="$(brew --prefix "$PG")/bin:$PATH"
brew services start "$PG"
for i in $(seq 1 30); do pg_isready -h localhost -p 5432 >/dev/null 2>&1 && break; sleep 1; done
pg_isready -h localhost -p 5432

# Same role and databases the old docker-compose file created.
psql -h localhost -d postgres -v ON_ERROR_STOP=1 <<'SQL'
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'payflow') THEN
    CREATE ROLE payflow LOGIN PASSWORD 'payflow' CREATEDB;
  END IF;
END $$;
SQL
for db in payflow_ledger payflow_ledger_test; do
  psql -h localhost -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$db'" | grep -q 1 \
    || createdb -h localhost -O payflow "$db"
done

if [ ! -d .git ]; then
  git init -b main
  git add -A
  git commit -m "payflow-webhook-service v1.3.0 (inherited state, see docs/FIN-2291-ledger-drift.md)"
fi
[ -f .env ] || cp .env.example .env

npm install
npm run db:migrate
npm run db:migrate:test
npm run db:seed               # production snapshot (201 payments, 286 ledger rows)

npm run lint
npm run test:unit
npm run test:integration || echo ">>> Expected: 1 failing integration test (signed event gets 401). This is the starting bug."

git add package-lock.json
git commit -m "Add package-lock.json" || true
echo "Prep done. Postgres keeps running as a Homebrew service (brew services stop $PG to stop it)."
