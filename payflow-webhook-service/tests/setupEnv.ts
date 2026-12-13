// Integration tests always run against the dedicated test database.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://payflow:payflow@localhost:5432/payflow_ledger_test';
process.env.PAYFLOW_WEBHOOK_SECRET = 'whsec_test_secret';
