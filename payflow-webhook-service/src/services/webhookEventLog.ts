import { pool } from '../db';

export async function alreadyProcessed(eventId: string): Promise<boolean> {
  const result = await pool.query('SELECT 1 FROM webhook_events WHERE event_id = $1 LIMIT 1', [eventId]);
  return (result.rowCount ?? 0) > 0;
}

export async function markProcessed(eventId: string, eventType: string): Promise<void> {
  await pool.query('INSERT INTO webhook_events (event_id, event_type) VALUES ($1, $2)', [eventId, eventType]);
}
