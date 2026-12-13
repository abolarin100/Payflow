import express from 'express';
import { webhookRouter } from './routes/webhooks';

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/webhooks', webhookRouter);

  return app;
}
