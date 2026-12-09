import midtransClient from 'midtrans-client';
import { DEFAULT_QR_EXPIRY_MINUTES } from './constants.js';
import { getMidtransConfig } from './env.js';

export function createCoreApi() {
  const { serverKey, clientKey } = getMidtransConfig();
  return new midtransClient.CoreApi({
    isProduction: false,
    serverKey,
    clientKey,
  });
}

/**
 * @param {import('midtrans-client').CoreApi} core
 */
export function createTransactionApi(core) {
  return core.transaction;
}

/**
 * Pick QR image URL from charge `actions` array.
 * @see https://docs.midtrans.com/reference/qris
 */
export function extractQrCodeUrl(chargeResponse) {
  const actions = chargeResponse?.actions;
  if (!Array.isArray(actions)) return null;

  const preferred =
    actions.find((a) => a?.name === 'generate-qr-code-v2') ||
    actions.find((a) => a?.name === 'generate-qr-code');

  return preferred?.url ?? null;
}

/**
 * Midtrans QRIS charge docs do not always include expiry_time on the charge body;
 * use API field when present, otherwise transaction_time + default window.
 */
export function resolveExpiryIso(chargeResponse) {
  if (chargeResponse?.expiry_time) {
    return toIsoUtc(chargeResponse.expiry_time);
  }
  const base = chargeResponse?.transaction_time
    ? parseMidtransTime(chargeResponse.transaction_time)
    : new Date();
  const d = new Date(base.getTime() + DEFAULT_QR_EXPIRY_MINUTES * 60 * 1000);
  return d.toISOString();
}

function parseMidtransTime(value) {
  const normalized = String(value).replace(' ', 'T') + '+07:00';
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function toIsoUtc(value) {
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function generateOrderId() {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `qris-${stamp}-${rand}`;
}

/**
 * @param {import('midtrans-client').CoreApi} core
 * @param {{ productName: string, amount: number, orderId: string }} params
 */
export async function createQrisCharge(core, { productName, amount, orderId }) {
  return core.charge({
    payment_type: 'qris',
    transaction_details: {
      order_id: orderId,
      gross_amount: amount,
    },
    item_details: [
      {
        id: 'item-1',
        price: amount,
        quantity: 1,
        name: productName.slice(0, 50),
      },
    ],
    qris: {
      acquirer: 'gopay',
    },
  });
}