import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyNotificationSignature } from '../lib/signature.js';

const SERVER_KEY = 'SB-Mid-server-test-key';
const SIG_KEY = 'SB-Mid-signature-secret-key';

function sign(payload, key, gross = payload.gross_amount) {
  const orderId = typeof payload.order_id === 'string' ? payload.order_id : String(payload.order_id);
  const statusCode =
    typeof payload.status_code === 'string' ? payload.status_code : String(payload.status_code);
  const grossStr = typeof gross === 'string' ? gross : String(gross);
  const input = `${orderId}${statusCode}${grossStr}${key}`;
  return createHash('sha512').update(input).digest('hex');
}

describe('verifyNotificationSignature', () => {
  it('accepts valid server-key signature', () => {
    const base = {
      order_id: 'order-1',
      status_code: '200',
      gross_amount: '5000.00',
    };
    const signature_key = sign(base, SERVER_KEY);
    expect(
      verifyNotificationSignature({ ...base, signature_key }, { serverKey: SERVER_KEY }),
    ).toEqual({ valid: true, matchedKey: 'server_key' });
  });

  it('accepts signature secret key when set', () => {
    const base = {
      order_id: 'order-2',
      status_code: '200',
      gross_amount: '10000.00',
    };
    const signature_key = sign(base, SIG_KEY);
    const r = verifyNotificationSignature({ ...base, signature_key }, {
      serverKey: SERVER_KEY,
      signatureKey: SIG_KEY,
    });
    expect(r).toEqual({ valid: true, matchedKey: 'signature_key' });
  });

  it('prefers signature_key match when both keys would verify', () => {
    const base = {
      order_id: 'order-3',
      status_code: '200',
      gross_amount: '5000.00',
    };
    const signature_key = sign(base, SIG_KEY);
    const r = verifyNotificationSignature({ ...base, signature_key }, {
      serverKey: SIG_KEY,
      signatureKey: SIG_KEY,
    });
    expect(r.matchedKey).toBe('signature_key');
  });

  it('accepts numeric gross_amount with two-decimal variant', () => {
    const body = {
      order_id: 'order-4',
      status_code: 200,
      gross_amount: 5000,
    };
    const signature_key = sign(body, SERVER_KEY, '5000.00');
    expect(
      verifyNotificationSignature({ ...body, signature_key }, { serverKey: SERVER_KEY }),
    ).toEqual({ valid: true, matchedKey: 'server_key' });
  });

  it('rejects invalid signature', () => {
    const base = {
      order_id: 'order-1',
      status_code: '200',
      gross_amount: '5000.00',
      signature_key: 'deadbeef',
    };
    expect(
      verifyNotificationSignature(base, { serverKey: SERVER_KEY }),
    ).toEqual({ valid: false, matchedKey: null });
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
        { serverKey: SERVER_KEY },
      ),
    ).toEqual({ valid: false, matchedKey: null });
  });
});