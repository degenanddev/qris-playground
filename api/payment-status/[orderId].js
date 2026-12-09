import { assertSandboxOnly } from '../../lib/env.js';
import { createCoreApi, createTransactionApi } from '../../lib/midtrans.js';
import { sendJson } from '../../lib/http.js';
import { normalizeTransactionStatus } from '../../lib/status.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const orderId = req.query?.orderId;
  if (!orderId || typeof orderId !== 'string') {
    return sendJson(res, 400, { error: 'orderId is required' });
  }

  try {
    assertSandboxOnly();
    const core = createCoreApi();
    const transaction = createTransactionApi(core);
    const statusResponse = await transaction.status(orderId);

    return sendJson(res, 200, {
      order_id: statusResponse.order_id,
      transaction_id: statusResponse.transaction_id,
      gross_amount: statusResponse.gross_amount,
      transaction_status: statusResponse.transaction_status,
      status: normalizeTransactionStatus(statusResponse.transaction_status),
      payment_type: statusResponse.payment_type,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch status';
    return sendJson(res, 502, { error: message });
  }
}