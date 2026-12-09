import crypto from 'node:crypto';

/**
 * Verify Midtrans HTTP notification signature.
 * SHA512(order_id + status_code + gross_amount + secret)
 * @see https://docs.midtrans.com/docs/access-keys
 * @see https://docs.midtrans.com/docs/https-notification-webhooks
 *
 * @param {Record<string, unknown>} payload
 * @param {{ serverKey: string, signatureKey?: string }} keys
 * @returns {{ valid: boolean, matchedKey: 'signature_key' | 'server_key' | null }}
 */
export function verifyNotificationSignature(payload, keys) {
  const received = asFieldString(payload.signature_key);
  const orderId = asFieldString(payload.order_id);
  const statusCode = asFieldString(payload.status_code);
  const grossVariants = grossAmountVariants(payload.gross_amount);

  const { serverKey, signatureKey } = keys;

  if (!received || !orderId || !statusCode || grossVariants.some((g) => g === '')) {
    return { valid: false, matchedKey: null };
  }

  const sigSecret = signatureKey?.trim() || '';
  if (sigSecret && matchesAnyVariant(orderId, statusCode, grossVariants, sigSecret, received)) {
    return { valid: true, matchedKey: 'signature_key' };
  }

  const srv = serverKey?.trim() || '';
  if (srv && matchesAnyVariant(orderId, statusCode, grossVariants, srv, received)) {
    return { valid: true, matchedKey: 'server_key' };
  }

  return { valid: false, matchedKey: null };
}

/** String coercion without reformatting (JSON numbers → decimal string form). */
function asFieldString(value) {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return String(value);
}

/** Candidates for gross_amount: literal string form plus two-decimal when numeric. */
function grossAmountVariants(gross) {
  const variants = [];
  if (gross === undefined || gross === null) {
    variants.push('');
    return variants;
  }
  if (typeof gross === 'string') {
    variants.push(gross);
    return variants;
  }
  if (typeof gross === 'number' && Number.isFinite(gross)) {
    variants.push(String(gross));
    variants.push(gross.toFixed(2));
    return variants;
  }
  variants.push(String(gross));
  return variants;
}

function matchesAnyVariant(orderId, statusCode, grossVariants, secret, received) {
  for (const gross of grossVariants) {
    const input = `${orderId}${statusCode}${gross}${secret}`;
    const expected = crypto.createHash('sha512').update(input).digest('hex');
    if (timingSafeEqualHex(expected, received)) return true;
  }
  return false;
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