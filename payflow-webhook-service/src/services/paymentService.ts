import { pool } from '../db';
import { PayFlowPayment } from '../types';

export async function insertPayment(p: PayFlowPayment): Promise<void> {
  await pool.query(
    `INSERT INTO payments (id, amount_minor, amount_refunded_minor, currency, status, reference, customer_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, updated_at = now()`,
    [p.id, p.amount, p.amount_refunded, p.currency, p.status, p.reference, p.customer.name],
  );
}

export async function updatePayment(p: PayFlowPayment): Promise<void> {
  const result = await pool.query(
    `UPDATE payments SET status = $2, amount_refunded_minor = $3, updated_at = now() WHERE id = $1`,
    [p.id, p.status, p.amount_refunded],
  );
  if (result.rowCount === 0) {
    console.warn(`payment ${p.id} not found, skipping status update`);
  }
}
