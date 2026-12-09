import { assertSandboxOnly } from '../lib/env.js';
import {
  createCoreApi,
  createQrisCharge,
  extractQrCodeUrl,
  generateOrderId,
  resolveExpiryIso,
} from '../lib/midtrans.js';
import { readJsonBody, sendJson } from '../lib/http.js';
import { validateCreatePaymentInput } from '../lib/validation.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    assertSandboxOnly();

    const body = await readJsonBody(req);
    const validated = validateCreatePaymentInput(body.productName ?? body.product_name, body.amount);
    if (!validated.ok) {
      return sendJson(res, 400, { error: validated.error });
    }

    const orderId = generateOrderId();
    const core = createCoreApi();
    const charge = await createQrisCharge(core, {
      productName: validated.productName,
      amount: validated.amount,
      orderId,
    });

    const qrCodeUrl = extractQrCodeUrl(charge);
    if (!qrCodeUrl) {
      return sendJson(res, 502, {
        error: 'Midtrans did not return a QR code URL. Check sandbox credentials and QRIS activation.',
      });
    }

    return sendJson(res, 200, {
      qr_code_url: qrCodeUrl,
      transaction_id: charge.transaction_id,
      order_id: charge.order_id,
      amount: validated.amount,
      product_name: validated.productName,
      expiry: resolveExpiryIso(charge),
      transaction_status: charge.transaction_status,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const isConfig = message.includes('MIDTRANS') || message.includes('Sandbox');
    return sendJson(res, isConfig ? 503 : 500, { error: message });
  }
}