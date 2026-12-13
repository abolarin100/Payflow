import { pool } from '../../src/db';

export async function resetDatabase(): Promise<void> {
  await pool.query('TRUNCATE payments, ledger_entries, webhook_events RESTART IDENTITY');
}

export async function closeDatabase(): Promise<void> {
  await pool.end();
}
