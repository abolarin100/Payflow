import { computeSignature, parseSignatureHeader } from '../../src/lib/signature';

describe('parseSignatureHeader', () => {
  it('reads the timestamp and every v1 signature', () => {
    expect(parseSignatureHeader('t=1764748800,v1=abc,v1=def')).toEqual({
      timestamp: 1764748800,
      signatures: ['abc', 'def'],
    });
  });

  it('rejects a header without a timestamp or signature', () => {
    expect(parseSignatureHeader(undefined)).toBeNull();
    expect(parseSignatureHeader('v1=abc')).toBeNull();
    expect(parseSignatureHeader('t=1764748800')).toBeNull();
  });
});

describe('computeSignature', () => {
  it('matches the PayFlow documentation test vector', () => {
    expect(computeSignature('{"id":"evt_test"}', 1764748800, 'whsec_doc_example')).toBe(
      '9fdcee65e75fb021a87f942f7052e7a7ab1e99933b244faf4af32b75af4d53e2',
    );
  });
});
