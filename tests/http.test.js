import { Readable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { readJsonBody } from '../lib/http.js';

function streamReq(text, extra = {}) {
  const req = Readable.from(text ? [Buffer.from(text)] : []);
  return Object.assign(req, extra);
}

describe('readJsonBody', () => {
  it('uses a pre-parsed object body (Vercel)', async () => {
    const req = streamReq('', { body: { amount: 5000, productName: 'Latte' } });
    await expect(readJsonBody(req)).resolves.toEqual({ amount: 5000, productName: 'Latte' });
  });

  it('parses a pre-parsed string body', async () => {
    const req = streamReq('', { body: '{"a":1}' });
    await expect(readJsonBody(req)).resolves.toEqual({ a: 1 });
  });

  it('falls back to the raw stream', async () => {
    const req = streamReq('{"b":2}');
    await expect(readJsonBody(req)).resolves.toEqual({ b: 2 });
  });

  it('rejects invalid JSON', async () => {
    await expect(readJsonBody(streamReq('{bad'))).rejects.toThrow('Invalid JSON');
  });
});