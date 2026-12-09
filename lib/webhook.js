import { verifyNotificationSignature } from './signature.js';
import { normalizeTransactionStatus } from './status.js';

/**
 * Process a Midtrans webhook in an idempotent, stateless way.
 *
 * - The `signature_key` MUST match SHA512(order_id+status_code+gross_amount+secret) using the
 *   Signature Secret Key (`MIDTRANS_SIGNATURE_KEY`) when set, or the Server Key for backward
 *   compatibility; otherwise the notification is rejected with 401 before any Midtrans call.
 * - After the signature passes, status is re-fetched from Midtrans via Get Status.
 * - Respond HTTP 200 once verified (even if status is pending) to stop retries.
 *
 * **Idempotency (no database):**
 * - No order state is persisted server-side; GET `/api/payment-status/:orderId` and the UI
 *   poll Midtrans as source of truth.
 * - Duplicate notifications are harmless: there are no server-side fulfillment side effects.
 * - A best-effort in-memory set (per warm serverless instance) flags repeats as
 *   `duplicate: true`; it is informational only and may miss duplicates across instances.
 *
 * @param {object} notificationJson Raw POST body
 * @param {{ serverKey: string, signatureKey?: string }} keys
 * @param {(n: object) => Promise<object>} fetchVerifiedStatus
 */
const seenNotifications = new Map();
const SEEN_TTL_MS = 24 * 60 * 60 * 1000;

function rememberNotification(key) {
  const now = Date.now();
  for (const [k, t] of seenNotifications) {
    if (now - t > SEEN_TTL_MS) seenNotifications.delete(k);
  }
  const duplicate = seenNotifications.has(key);
  seenNotifications.set(key, now);
  return duplicate;
}

export async function handleMidtransWebhook(notificationJson, keys, fetchVerifiedStatus) {
  const verification = verifyNotificationSignature(notificationJson, keys);
  if (!verification.valid) {
    return { ok: false, status: 401, message: 'Invalid signature.', signature_matched_key: null };
  }

  let statusResponse;
  try {
    statusResponse = await fetchVerifiedStatus(notificationJson);
  } catch {
    return {
      ok: false,
      status: 502,
      message: 'Could not confirm notification with Midtrans.',
      signature_matched_key: verification.matchedKey,
    };
  }
  const normalized = normalizeTransactionStatus(statusResponse.transaction_status);

  const dedupeKey = [
    notificationJson.order_id,
    notificationJson.status_code,
    statusResponse.transaction_status,
  ].join('|');

  return {
    ok: true,
    status: 200,
    order_id: statusResponse.order_id,
    transaction_status: statusResponse.transaction_status,
    normalized_status: normalized,
    duplicate: rememberNotification(dedupeKey),
    signature_matched_key: verification.matchedKey,
  };
}