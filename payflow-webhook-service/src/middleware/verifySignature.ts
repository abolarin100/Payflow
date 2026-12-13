import { NextFunction, Request, Response } from 'express';
import { config } from '../config';
import { computeSignature, parseSignatureHeader } from '../lib/signature';

export function verifySignature(req: Request, res: Response, next: NextFunction): void {
  const parsed = parseSignatureHeader(req.header('PayFlow-Signature'));
  if (!parsed) {
    res.status(400).json({ error: 'missing or malformed PayFlow-Signature header' });
    return;
  }

  const payload = JSON.stringify(req.body);
  const expected = computeSignature(payload, parsed.timestamp, config.webhookSecret);

  if (!parsed.signatures.includes(expected)) {
    res.status(401).json({ error: 'invalid signature' });
    return;
  }
  next();
}
