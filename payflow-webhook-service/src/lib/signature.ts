import crypto from 'crypto';

export interface ParsedSignature {
  timestamp: number;
  signatures: string[];
}

/** Parses `PayFlow-Signature: t=1764748800,v1=<hex>[,v1=<hex>]` */
export function parseSignatureHeader(header: string | undefined): ParsedSignature | null {
  if (!header) return null;
  let timestamp = NaN;
  const signatures: string[] = [];
  for (const part of header.split(',')) {
    const [key, value] = part.trim().split('=');
    if (key === 't') timestamp = Number(value);
    if (key === 'v1' && value) signatures.push(value);
  }
  if (!Number.isFinite(timestamp) || signatures.length === 0) return null;
  return { timestamp, signatures };
}

/** HMAC-SHA256 over `${timestamp}.${payload}`, hex encoded. */
export function computeSignature(payload: string | Buffer, timestamp: number, secret: string): string {
  return crypto.createHmac('sha256', secret).update(`${timestamp}.`).update(payload).digest('hex');
}
