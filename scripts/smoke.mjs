/**
 * Live sandbox smoke test — requires MIDTRANS_SERVER_KEY in environment.
 * Usage: cp .env.example .env && fill keys && npm run smoke
 */
import { createCoreApi, createQrisCharge, extractQrCodeUrl, generateOrderId } from '../lib/midtrans.js';

// Load .env in local dev if present (optional; Vercel injects env at runtime)
try {
  const { readFileSync, existsSync } = await import('node:fs');
  const path = await import('node:path');
  const envPath = path.join(process.cwd(), '.env');
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, 'utf8').split('\n')) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m && !process.env[m[1].trim()]) {
        process.env[m[1].trim()] = m[2].trim();
      }
    }
  }
} catch {
  /* ignore */
}

if (String(process.env.MIDTRANS_IS_PRODUCTION).toLowerCase() === 'true') {
  console.error('Refusing smoke test: MIDTRANS_IS_PRODUCTION is true.');
  process.exit(1);
}

const core = createCoreApi();
const orderId = generateOrderId();
const amount = 5000;

console.log('Creating sandbox QRIS charge…', { orderId, amount });

const charge = await createQrisCharge(core, {
  productName: 'Smoke Test',
  amount,
  orderId,
});

const qr = extractQrCodeUrl(charge);
console.log('Charge OK:', {
  transaction_id: charge.transaction_id,
  order_id: charge.order_id,
  transaction_status: charge.transaction_status,
  qr_code_url: qr,
});
console.log(
  '\nNext: open https://simulator.sandbox.midtrans.com/openapi/qris/index and paste the QR URL.',
);