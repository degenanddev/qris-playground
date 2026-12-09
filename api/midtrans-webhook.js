import { getMidtransConfig, assertSandboxOnly } from '../lib/env.js';
import { createCoreApi, createTransactionApi } from '../lib/midtrans.js';
import { readJsonBody, sendJson } from '../lib/http.js';
import { handleMidtransWebhook } from '../lib/webhook.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    assertSandboxOnly();
    const { serverKey } = getMidtransConfig();
    const body = await readJsonBody(req);

    const core = createCoreApi();
    const transaction = createTransactionApi(core);

    const result = await handleMidtransWebhook(body, serverKey, (notification) =>
      transaction.notification(notification),
    );

    if (!result.ok) {
      return sendJson(res, result.status, { error: result.message });
    }

    return sendJson(res, 200, {
      received: true,
      order_id: result.order_id,
      transaction_status: result.transaction_status,
      normalized_status: result.normalized_status,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook processing failed';
    return sendJson(res, 500, { error: message });
  }
}