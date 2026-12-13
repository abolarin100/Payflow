# payflow-webhook-service

Receives PayFlow payment webhooks and books captures and refunds into the finance ledger (Postgres).

> Status: inherited service. See `docs/FIN-2291-ledger-drift.md` for open issues and `docs/payflow-webhooks.md` for the provider contract.

## Stack

Node.js 26 LTS, TypeScript 7, Express 5, `pg`, Jest 30 (SWC) + Supertest, Postgres (local install, 17 or newer).

## Getting started

Needs a local Postgres on `localhost:5432` with role `payflow` / `payflow` and databases `payflow_ledger` and `payflow_ledger_test`.

```bash
cp .env.example .env
npm install
npm run db:migrate            # dev database
npm run db:seed               # load the production snapshot
npm run dev                   # http://localhost:3000
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Run the service with reload (tsx) |
| `npm run lint` | Type-check |
| `npm run test:unit` | Unit tests |
| `npm run test:integration` | Integration tests against `payflow_ledger_test` (needs local Postgres) |
| `npm run db:migrate` | Apply `db/migrations/*.sql` |
| `npm run db:seed` | Reset the dev database to the production snapshot |
| `npm run test:coverage` | All tests with an HTML coverage report in `coverage/lcov-report/` |
| `npm run replay` | Send the deliveries PayFlow is still retrying (`fixtures/payflow-pending-retries.json`) to the running service |

## Layout

```
src/
  app.ts                     Express app
  routes/webhooks.ts         POST /webhooks/payflow
  middleware/verifySignature.ts
  handlers/paymentWebhook.ts
  services/                  payments, ledger, webhook event log, finance notifier
  db/migrator.ts             tiny SQL migration runner
db/migrations/               schema
db/seed/production_snapshot_2026-12-08.sql   copy of production, 2026-12-08 08:00 UTC
fixtures/payflow-pending-retries.json        deliveries PayFlow is still retrying
```

## Docs

- `docs/FIN-2291-ledger-drift.md`: the open finance ticket
- `docs/payflow-payments-report-2026-12-08.csv`: PayFlow payments report (one row per payment)
- `docs/payflow-failed-deliveries-2026-12-08.csv`: PayFlow dashboard export of failed deliveries
- `docs/payflow-webhooks.md`: provider contract

## Endpoint

`POST /webhooks/payflow`, signed with `PayFlow-Signature` (see provider docs). Local secret: `whsec_local_dev_only`.

## Database access

Host `localhost`, port `5432`, user `payflow`, password `payflow`, databases `payflow_ledger` (dev) and `payflow_ledger_test` (tests).
