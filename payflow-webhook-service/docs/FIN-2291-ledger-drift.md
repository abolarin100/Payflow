# FIN-2291: Ledger drifts from PayFlow

**Reported by:** Finance operations
**Priority:** High
**Component:** payflow-webhook-service

## What finance sees

- Our ledger total does not match PayFlow. PayFlow's payments report from this morning is attached: `docs/payflow-payments-report-2026-12-08.csv`.
- Some captures appear twice in `ledger_entries`. Some refunds too.
- Some payments that PayFlow shows as captured never reached our ledger at all. It seems to be the same merchants every time, and it started late last week.
- Some payments show `pending` or `processing` in our database while PayFlow shows them as `succeeded` or `refunded`.
- The PayFlow dashboard shows a lot of failed deliveries. Export from this morning attached: `docs/payflow-failed-deliveries-2026-12-08.csv`.

We need the ledger to match PayFlow before the December close, and we need to know which entries are wrong and why.

## Comments

**Platform lead:** No new infrastructure this quarter: no Redis, no queue, no new managed services. Whatever we do has to run on the existing Node service and Postgres.

**Finance controller:** Ledger rows are audit records. Never delete or rewrite them. If rows are wrong, flag them so we can reverse them in the next close. Anything booked by hand or by a script must be traceable to a PayFlow payment.

**DBA:** Schema changes must be additive (new tables, new nullable columns, new indexes). The ledger table is written all day, so no long locks. `db/seed/production_snapshot_2026-12-08.sql` is this morning's copy of production for local work.

**Security:** Whatever changes, the webhook endpoint must keep rejecting requests that weren't sent by PayFlow.

**Previous maintainer (handover):** The signature integration test has been red for a while, didn't get to it. Duplicate check was added in v1.2 (`webhook_events`) but finance still reports doubles. PayFlow support exported the deliveries they are still retrying to us: `fixtures/payflow-pending-retries.json` (`npm run replay` sends them).
