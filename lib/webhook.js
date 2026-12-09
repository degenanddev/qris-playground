import { verifyNotificationSignature } from './signature.js';
import { normalizeTransactionStatus } from './status.js';

/**
 * Process a Midtrans webhook in an idempotent, stateless way.
 *
 * - The `signature_key` MUST match SHA512(order_id+status_code+gross_amount+ServerKey);
 *   otherwise the notification is rejected with 401 before any Midtrans call.
 * - After the signature passes, `transaction.notification()` re-fetches the status from
 *   Midtrans, so the returned status is Midtrans' own, not the payload's claim.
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
 * @param {string} serverKey
 * @param {(n: object) => Promise<object>} fetchVerifiedStatus from `api.transaction.notification`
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

export async function handleMidtransWebhook(notificationJson, serverKey, fetchVerifiedStatus) {
  const signatureOk = verifyNotificationSignature(notificationJson, serverKey);
  if (!signatureOk) {
    return { ok: false, status: 401, message: 'Invalid signature.' };
  }

  let statusResponse;
  try {
    statusResponse = await fetchVerifiedStatus(notificationJson);
  } catch {
    return { ok: false, status: 502, message: 'Could not confirm notification with Midtrans.' };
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
  };
}