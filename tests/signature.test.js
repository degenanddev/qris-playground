import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyNotificationSignature } from '../lib/signature.js';

const SERVER_KEY = 'SB-Mid-server-test-key';

function sign(payload, key) {
  const input = `${payload.order_id}${payload.status_code}${payload.gross_amount}${key}`;
  return createHash('sha512').update(input).digest('hex');
}

describe('verifyNotificationSignature', () => {
  it('accepts valid signature', () => {
    const base = {
      order_id: 'order-1',
      status_code: '200',
      gross_amount: '5000.00',
    };
    const signature_key = sign(base, SERVER_KEY);
    expect(verifyNotificationSignature({ ...base, signature_key }, SERVER_KEY)).toBe(true);
  });

  it('rejects invalid signature', () => {
    const base = {
      order_id: 'order-1',
      status_code: '200',
      gross_amount: '5000.00',
      signature_key: 'deadbeef',
    };
    expect(verifyNotificationSignature(base, SERVER_KEY)).toBe(false);
  });

  it('rejects tampered gross_amount', () => {
    const base = {
      order_id: 'order-1',
      status_code: '200',
      gross_amount: '5000.00',
    };
    const signature_key = sign(base, SERVER_KEY);
    expect(
      verifyNotificationSignature(
        { ...base, gross_amount: '1.00', signature_key },
        SERVER_KEY,
      ),
    ).toBe(false);
  });
});