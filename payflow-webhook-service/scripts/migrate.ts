import { config } from '../src/config';
import { runMigrations } from '../src/db/migrator';

const target = process.argv.includes('--test')
  ? process.env.TEST_DATABASE_URL ?? 'postgres://payflow:payflow@localhost:5432/payflow_ledger_test'
  : config.databaseUrl;

runMigrations(target)
  .then((applied) => {
    console.log(applied.length ? `applied: ${applied.join(', ')}` : 'database is up to date');
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
