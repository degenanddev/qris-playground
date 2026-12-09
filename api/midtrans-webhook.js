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
    const { serverKey, signatureKey } = getMidtransConfig();
    const body = await readJsonBody(req);

    const core = createCoreApi();
    const transaction = createTransactionApi(core);

    // The SDK's notification() looks up by transaction_id; fall back to order_id
    // (Midtrans' Get Status accepts either) when it is absent.
    const result = await handleMidtransWebhook(
      body,
      { serverKey, signatureKey },
      (notification) => transaction.status(notification.transaction_id || notification.order_id),
    );

    console.log(
      JSON.stringify({
        event: 'midtrans_webhook',
        order_id: result.order_id ?? body?.order_id,
        accepted: result.ok,
        http_status: result.status,
        transaction_status: result.transaction_status,
        duplicate: result.duplicate,
        signature_matched_key: result.signature_matched_key ?? null,
      }),
    );

    if (!result.ok) {
      return sendJson(res, result.status, { error: result.message });
    }

    return sendJson(res, 200, {
      received: true,
      order_id: result.order_id,
      transaction_status: result.transaction_status,
      normalized_status: result.normalized_status,
      duplicate: result.duplicate,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook processing failed';
    return sendJson(res, 500, { error: message });
  }
}