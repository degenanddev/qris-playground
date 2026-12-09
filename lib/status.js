/**
 * Map Midtrans transaction_status to UI-friendly status.
 * @see https://docs.midtrans.com/reference/transaction-status
 * @param {string | undefined} transactionStatus
 * @returns {'pending' | 'paid' | 'expired' | 'failed'}
 */
export function normalizeTransactionStatus(transactionStatus) {
  const s = String(transactionStatus || '').toLowerCase();
  if (s === 'settlement' || s === 'capture') {
    return 'paid';
  }
  if (s === 'expire' || s === 'expired') {
    return 'expired';
  }
  if (s === 'deny' || s === 'cancel' || s === 'failure' || s === 'failed') {
    return 'failed';
  }
  return 'pending';
}