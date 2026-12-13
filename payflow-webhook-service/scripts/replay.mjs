#!/usr/bin/env node
// Sends PayFlow deliveries from a capture file to the webhook endpoint, several in flight at once.
// Default: fixtures/payflow-pending-retries.json, the deliveries PayFlow is still retrying.
// Each delivery is sent with the attempt number and signature it had when it was captured.
//
//   npm run replay -- [--file fixtures/payflow-pending-retries.json] [--url http://localhost:3000/webhooks/payflow]
//                     [--concurrency 20] [--retries 0] [--limit N]
//
// --retries N re-sends a delivery that got a non-2xx/timeout/connection error, like PayFlow does.
// A summary is printed and the full results are written to replay-results/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadDotEnv() {
  const file = join(ROOT, '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
loadDotEnv();

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : fallback;
};
const file = resolve(ROOT, arg('file', 'fixtures/payflow-pending-retries.json'));
const url = arg('url', `http://localhost:${process.env.PORT ?? 3000}/webhooks/payflow`);
const concurrency = Number(arg('concurrency', 20));
const retries = Number(arg('retries', 0));
const secret = process.env.PAYFLOW_WEBHOOK_SECRET ?? 'whsec_local_dev_only';
const TIMEOUT_MS = 10_000; // PayFlow gives up on a delivery after 10 seconds

const all = JSON.parse(readFileSync(file, 'utf8')).deliveries;
const deliveries = all.slice(0, Number(arg('limit', all.length)));

const sign = (raw, ts) => crypto.createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function deliver(d) {
  const attempts = [];
  const ts = Math.floor(Date.now() / 1000) - (d.signatureAgeSeconds ?? 0);
  for (let attempt = 0; attempt <= retries; attempt++) {
    const started = performance.now();
    let status;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'PayFlow-Signature': `t=${ts},v1=${sign(d.rawBody, ts)}`,
          'PayFlow-Delivery-Attempt': String((d.attempt ?? 1) + attempt),
        },
        body: d.rawBody,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      await res.arrayBuffer();
      status = res.status;
    } catch (err) {
      status = err.name === 'TimeoutError' ? 'timeout' : (err.cause?.code ?? 'error');
    }
    const ms = Math.round(performance.now() - started);
    attempts.push({ status, ms });
    if (typeof status === 'number' && status >= 200 && status < 300) break;
    if (attempt < retries) await sleep(250 * 2 ** attempt);
  }
  const last = attempts[attempts.length - 1];
  return { seq: d.seq, eventId: d.eventId, type: d.type, status: last.status, ms: last.ms, attempts: attempts.length };
}

const results = [];
let next = 0;
const startedAt = performance.now();
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (next < deliveries.length) {
      const d = deliveries[next++];
      results.push(await deliver(d));
    }
  }),
);
const elapsed = ((performance.now() - startedAt) / 1000).toFixed(1);

results.sort((a, b) => a.seq - b.seq);
const byStatus = {};
for (const r of results) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
const latencies = results.map((r) => r.ms).sort((a, b) => a - b);
const pct = (p) => latencies[Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))];

console.log(`replayed ${results.length} deliveries to ${url} in ${elapsed}s (concurrency ${concurrency}, retries ${retries})`);
console.log(`responses by status: ${JSON.stringify(byStatus)}`);
console.log(`latency ms: p50=${pct(50)} p95=${pct(95)} p99=${pct(99)} max=${latencies[latencies.length - 1]}`);
const slow = results.filter((r) => r.ms >= TIMEOUT_MS || r.status === 'timeout');
console.log(`deliveries at or over the 10 s PayFlow timeout: ${slow.length}`);

mkdirSync(join(ROOT, 'replay-results'), { recursive: true });
const out = join(ROOT, 'replay-results', `replay-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
writeFileSync(out, JSON.stringify({ url, concurrency, retries, elapsedSeconds: Number(elapsed), byStatus, results }, null, 2));
console.log(`full results: ${out}`);
