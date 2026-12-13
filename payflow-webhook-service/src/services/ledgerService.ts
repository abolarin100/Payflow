import { pool } from '../db';
import { PayFlowPayment } from '../types';

export async function bookCapture(eventId: string, p: PayFlowPayment): Promise<void> {
  await pool.query(
    `INSERT INTO ledger_entries (event_id, payment_id, entry_type, amount_minor, currency)
     VALUES ($1, $2, 'capture', $3, $4)`,
    [eventId, p.id, p.amount, p.currency],
  );
}

export async function bookRefund(eventId: string, p: PayFlowPayment): Promise<void> {
  await pool.query(
    `INSERT INTO ledger_entries (event_id, payment_id, entry_type, amount_minor, currency)
     VALUES ($1, $2, 'refund', $3, $4)`,
    [eventId, p.id, -p.amount_refunded, p.currency],
  );
}
