import crypto from 'node:crypto';

/**
 * Verify Midtrans HTTP notification signature.
 * SHA512(order_id + status_code + gross_amount + ServerKey)
 * @see https://docs.midtrans.com/docs/https-notification-webhooks
 * @see https://docs.midtrans.com/reference/handle-notifications
 *
 * @param {{ order_id?: string, status_code?: string, gross_amount?: string, signature_key?: string }} payload
 * @param {string} serverKey
 */
export function verifyNotificationSignature(payload, serverKey) {
  const orderId = payload.order_id ?? '';
  const statusCode = payload.status_code ?? '';
  const grossAmount = payload.gross_amount ?? '';
  const received = payload.signature_key ?? '';

  if (!orderId || !statusCode || !grossAmount || !received || !serverKey) {
    return false;
  }

  const input = `${orderId}${statusCode}${grossAmount}${serverKey}`;
  const expected = crypto.createHash('sha512').update(input).digest('hex');
  return timingSafeEqualHex(expected, received);
}

function timingSafeEqualHex(a, b) {
  try {
    const ba = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    if (ba.length !== bb.length) return false;
    return crypto.timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}