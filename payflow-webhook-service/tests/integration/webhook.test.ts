import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { createApp } from '../../src/app';
import { pool } from '../../src/db';
import { closeDatabase, resetDatabase } from '../helpers/db';
import { signedHeaders } from '../helpers/signing';

const app = createApp();
const capturedEvent = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'payment-captured.json'), 'utf8').trim();

describe('POST /webhooks/payflow', () => {
  beforeEach(resetDatabase);
  afterAll(closeDatabase);

  it('reports healthy', async () => {
    await request(app).get('/health').expect(200, { ok: true });
  });

  it('rejects an event signed with the wrong secret', async () => {
    const res = await request(app)
      .post('/webhooks/payflow')
      .set({ 'Content-Type': 'application/json', 'PayFlow-Signature': 't=1764748800,v1=deadbeef' })
      .send(capturedEvent);
    expect(res.status).toBe(401);
  });

  it('accepts a correctly signed event and books the capture', async () => {
    const res = await request(app).post('/webhooks/payflow').set(signedHeaders(capturedEvent)).send(capturedEvent);

    expect(res.status).toBe(200);
    const { rows } = await pool.query('SELECT entry_type, amount_minor FROM ledger_entries');
    expect(rows).toEqual([{ entry_type: 'capture', amount_minor: '4750000' }]);
  });
});
