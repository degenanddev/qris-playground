import { describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * Ensures every Vercel `/api` handler resolves shared `lib/` imports (nested routes need `../../lib`).
 */
const require = createRequire(import.meta.url);
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const handlers = [
  { id: 'create-payment', modulePath: join(repoRoot, 'api/create-payment.js') },
  { id: 'midtrans-webhook', modulePath: join(repoRoot, 'api/midtrans-webhook.js') },
  {
    id: 'payment-status',
    modulePath: join(repoRoot, 'api/payment-status/[orderId].js'),
  },
];

describe('api handler modules load', () => {
  for (const { id, modulePath } of handlers) {
    it(`imports ${id} without ERR_MODULE_NOT_FOUND`, async () => {
      const url = new URL(`file://${modulePath}`);
      const mod = await import(url.href);
      expect(typeof mod.default).toBe('function');
    });
  }
});

describe('api handler import paths (nested depth)', () => {
  it('payment-status uses ../../lib for shared code', () => {
    const fs = require('node:fs');
    const src = fs.readFileSync(
      join(repoRoot, 'api/payment-status/[orderId].js'),
      'utf8',
    );
    expect(src).toMatch(/from ['"]\.\.\/\.\.\/lib\//);
    expect(src).not.toMatch(/from ['"]\.\.\/lib\//);
  });
});