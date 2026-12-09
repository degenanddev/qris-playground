import { afterEach, describe, expect, it } from 'vitest';
import { assertSandboxOnly, getMidtransConfig } from '../lib/env.js';

describe('sandbox env guards', () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env = { ...prev };
  });

  it('refuses production mode', () => {
    process.env.MIDTRANS_IS_PRODUCTION = 'true';
    process.env.MIDTRANS_SERVER_KEY = 'SB-test';
    expect(() => assertSandboxOnly()).toThrow(/Production mode is disabled/);
    expect(() => getMidtransConfig()).toThrow(/Sandbox/);
  });
});