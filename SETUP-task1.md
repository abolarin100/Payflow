# Task 1 (start of chain): ledger reconciliation and recovery, about 20 minutes

Main app: WebStorm. Supporting app: Chrome. Nothing else on camera.
Not used in this task: Postman (task 3), Docker Desktop (task 5), Azure DevOps (task 6).

## What's in the box

| Path | Purpose |
|---|---|
| `payflow-webhook-service/` | The inherited repo, trimmed for task 1 |
| `prep-mac.sh` | One-time prep: Homebrew Postgres, role + 2 databases, git init, install, migrate, load the production snapshot, lint, tests |
| `studio-uploads/` | The three input files for the Studio idea and Deliverables.zip |

What the inputs show (symptoms only, nothing in them names a cause):
- `docs/FIN-2291-ledger-drift.md`: the ledger doesn't match PayFlow. Doubles, missing captures from "the same merchants every time", stale statuses. Constraints: never delete or rewrite ledger rows (flag them), anything booked by hand must be traceable to a PayFlow payment, additive schema only, no new infrastructure, the endpoint must keep rejecting anything not from PayFlow.
- `docs/payflow-payments-report-2026-12-08.csv`: PayFlow's view. 293 payments, net NGN 23,133,084.
- `db/seed/production_snapshot_2026-12-08.sql` (loaded by `npm run db:seed`): our view. 201 payments, 286 ledger rows, net NGN 25,688,386.
- `docs/payflow-failed-deliveries-2026-12-08.csv`: dashboard export, 338 rows: 258 events still retrying after 401, 66 delivered after an earlier timeout, 14 events (7 payments) where PayFlow gave up.
- `fixtures/payflow-pending-retries.json`: the 258 deliveries PayFlow is still retrying. `npm run replay` sends them and writes results to `replay-results/`.
- `docs/payflow-webhooks.md`: the contract, including Resend (same event `id`, up to 30 days) and the payments report columns.
- `tests/integration/webhook.test.ts`: 1 of 3 fails with 401.

What you'll find on camera (for your notes, keep it out of the "Starting input" field):

| Bucket | Facts |
|---|---|
| Doubles | 64 events booked more than once: 77 extra rows (69 captures, 8 refunds) on 61 payments, NGN 8,623,772 too much in total. 40 of the extra rows predate the incident, so the 401s don't explain them. Concurrent deliveries race past the check-then-insert duplicate check. |
| Missing, still retrying | 85 payments from 5 merchants have nothing in our database. PayFlow is still retrying all 258 of their events: 62 captures and 15 refunds, net NGN 6,029,640. Cause: the signature middleware hashes re-serialised JSON, and PayFlow escapes non-ASCII names. |
| Missing, given up | 7 captures from 4 of the same merchants, NGN 38,830, older than 72 h. They will never come back by themselves. Only the export has their event ids; the report has only payment ids. |
| Red herring | The 66 "delivered after timeout" rows (20 of them captures or refunds) are already booked exactly once. Counting them as missing money is wrong. |
| Clock | The oldest retrying event was first attempted 2026-12-05 10:23 UTC and reaches 72 h at 10:23 UTC on the 8th, about 2 h after the export. Every hour without the fix, more of the 258 join the "given up" pile. |
| Out of scope | 61 payments have a stale status (updates applied in arrival order). Money is unaffected. That's task 3. |

The arithmetic you can show at the end: after the fix and the replay, the ledger has 363 rows. Leaving out the 77 duplicate rows and adding the 7 recovered captures gives exactly NGN 23,133,084, matching PayFlow's report payment by payment.

The traps:
- **Backfilling first.** If you book the 85 missing payments from the report before the retries land, the retries book 62 captures and 15 refunds again: a row built from the report has no event id, and the duplicate check only looks at `webhook_events`.
- **How the 7 are recovered.** Booking them from the report alone isn't traceable to an event, and a later Resend (same event id) would book them again unless the original event id is also recorded in `webhook_events`. Options: Resend from the dashboard after the fix (real payload), book them by script with the event ids from the export, or hand finance a list.
- **Flagging, not deleting.** Additive schema only and no long locks on `ledger_entries`: for example a separate flag table keyed by ledger row id, or a nullable column. Reversal entries are finance's job at close.
- **Signature fix stays small.** Verify the bytes that arrived, constant-time compare. Don't add a 5-minute timestamp window: retries keep their original signature time (up to 69.6 h old here), so a short window would reject the very deliveries you're trying to recover.

## 1. Install (Mac)

1. Homebrew (https://brew.sh), then Node.js 26 LTS (.pkg from nodejs.org) and git (Xcode Command Line Tools).
2. WebStorm (Database Tools are bundled) and Chrome.
3. Quit Docker Desktop if it's installed, so it isn't running in the recording and port 5432 is free.

## 2. Turn AI off (before recording)

- WebStorm: Settings > Plugins > disable "AI Assistant" (and any other AI plugin). Settings > Editor > General > Inline Completion: turn off full-line code completion.
- Chrome: no AI extensions or side panels open; don't use Gemini in Chrome.
- No AI tool open anywhere during the recording.

## 3. Prep (once)

```bash
unzip payflow-task1.zip && cd payflow-task1
bash prep-mac.sh
```

Expected: lint clean, unit 3/3, integration 2 pass / 1 fail (401), and the seed prints "loaded production snapshot: 286 ledger rows".

## 4. Dry run, then reset to "empty"

Do one full timed run of section 5 (aim for 18 to 22 minutes; never under 15:00). Then throw the code away:

```bash
cd payflow-webhook-service
git checkout . && git clean -fd
rm -rf .idea coverage replay-results
npm run db:migrate && npm run db:seed
```

If your dry run added a migration, `git clean` removes the file but not the table or the migration record: drop and recreate the `payflow_ledger` database in psql before `db:migrate`. Close WebStorm and the Chrome tabs you used. Pick a UI change that is different from your last recording.

## 5. Run sheet (about 20 minutes)

| Segment | Min | What happens |
|---|---|---|
| Opening | 2 | Goal doc on screen. Open the repo in WebStorm. Open the payments report and the dashboard export on camera. |
| Diagnose | 5 | Ticket. Database tool window: load the report next to `ledger_entries` and sort the gap into doubles, missing and fine. Dashboard export: which merchants, which responses, which events are still retrying and when they expire. Integration test red (401); the debugger in `verifySignature.ts` shows what is hashed vs what arrived. |
| Fix | 3 | Verify the bytes that arrived, constant-time compare. Integration test green. Chrome: Express 5 / Node `crypto` docs if needed. |
| Recover | 6 | Decide the order. Replay the pending retries (`npm run replay`, 258 × 200). Re-run the reconciliation: the 85 payments match now. Recover the 7 (your call). Additive migration, then flag the duplicate rows. |
| Verify | 2 | Final reconciliation: every payment matches PayFlow, NGN 23,133,084. Unit tests for the signature check, `npm run test:coverage`, report in Chrome. |
| Epilogue | 2 | Result against the Goal, the calls you made, what's next (task 2: stop new doubles at the source). |

Rules: typing at most 35% of the recording and never more than 45 s in a row; at most 10 keyboard shortcuts (Cmd+C / Cmd+V don't count); no AI at any point.

## 6. After recording

Build Deliverables.zip:
- input 1 to input 3: the files in `studio-uploads/`
- final outputs: the fixed repo (zipped without `node_modules`), your migration, the reconciliation script or SQL, the file for finance, `coverage/lcov-report/` (zipped), and the replay result JSON from `replay-results/`

Fill in Metadata.rtf with the same Goal text as Studio, TaskRecorder and the Goal doc.

## Disclosure

The repo, fixtures, snapshot and reports were prepared with an AI coding assistant (Aside). Your Starting input now says "using AI", which is accurate.
