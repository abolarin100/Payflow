import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ?? 'postgres://payflow:payflow@localhost:5432/payflow_ledger',
  webhookSecret: process.env.PAYFLOW_WEBHOOK_SECRET ?? 'whsec_local_dev_only',
};
