import { computeSignature } from '../../src/lib/signature';

export const TEST_SECRET = 'whsec_test_secret';

/** PayFlow-style headers for a test request. */
export function signedHeaders(rawBody: string, timestamp = Math.floor(Date.now() / 1000)) {
  return {
    'Content-Type': 'application/json',
    'PayFlow-Signature': `t=${timestamp},v1=${computeSignature(rawBody, timestamp, TEST_SECRET)}`,
  };
}
