import { runMigrations } from '../../src/db/migrator';

export default async function globalSetup(): Promise<void> {
  const url = process.env.TEST_DATABASE_URL ?? 'postgres://payflow:payflow@localhost:5432/payflow_ledger_test';
  await runMigrations(url);
}
