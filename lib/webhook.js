import { verifyNotificationSignature } from './signature.js';
import { normalizeTransactionStatus } from './status.js';

/**
 * Process a Midtrans webhook in an idempotent, stateless way.
 *
 * **Approach (no database):**
 * - Verify `signature_key` OR use SDK `transaction.notification()` which re-fetches status from Midtrans.
 * - Always respond HTTP 200 to stop retries once verification succeeds (even if status is pending).
 * - Do not persist order state on the server; GET `/api/payment-status/:orderId` and the UI poll Midtrans as source of truth.
 *
 * **Limits on serverless:**
 * - Duplicate `settlement` notifications are harmless because we do not double-fulfill anything server-side.
 * - Without a store, we cannot dedupe webhook delivery for side effects (emails, inventory); this playground has none.
 * - Out-of-order notifications should be ignored by clients unless confirmed via Get Status API (Midtrans best practice).
 *
 * @param {object} notificationJson Raw POST body
 * @param {string} serverKey
 * @param {(n: object) => Promise<object>} fetchVerifiedStatus from `api.transaction.notification`
 */
export async function handleMidtransWebhook(notificationJson, serverKey, fetchVerifiedStatus) {
  const signatureOk = verifyNotificationSignature(notificationJson, serverKey);

  let statusResponse;
  try {
    statusResponse = await fetchVerifiedStatus(notificationJson);
  } catch {
    if (!signatureOk) {
      return { ok: false, status: 401, message: 'Invalid notification.' };
    }
    throw new Error('Failed to verify notification with Midtrans.');
  }

  if (!signatureOk) {
    // notification() succeeded — treat as verified via Get Status (Midtrans-recommended).
  }

  const normalized = normalizeTransactionStatus(statusResponse.transaction_status);

  return {
    ok: true,
    status: 200,
    order_id: statusResponse.order_id,
    transaction_status: statusResponse.transaction_status,
    normalized_status: normalized,
  };
}