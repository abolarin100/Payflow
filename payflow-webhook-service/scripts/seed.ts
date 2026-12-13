import fs from 'fs';
import path from 'path';
import { Client } from 'pg';
import { config } from '../src/config';

// Resets the dev database to the production snapshot (db/seed/production_snapshot_2026-12-08.sql).
async function main() {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'seed', 'production_snapshot_2026-12-08.sql'), 'utf8');
  const client = new Client({ connectionString: config.databaseUrl });
  await client.connect();
  try {
    await client.query(sql);
    const { rows } = await client.query<{ n: string }>('SELECT count(*) AS n FROM ledger_entries');
    console.log(`loaded production snapshot: ${rows[0].n} ledger rows`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
