import {
  MAX_AMOUNT_IDR,
  MAX_PRODUCT_NAME_LENGTH,
  MIN_AMOUNT_IDR,
} from './constants.js';

/**
 * @param {unknown} productName
 * @param {unknown} amount
 * @returns {{ ok: true, productName: string, amount: number } | { ok: false, error: string }}
 */
export function validateCreatePaymentInput(productName, amount) {
  if (typeof productName !== 'string') {
    return { ok: false, error: 'Product name must be a string.' };
  }

  const trimmed = productName.trim();
  if (!trimmed) {
    return { ok: false, error: 'Product name is required.' };
  }
  if (trimmed.length > MAX_PRODUCT_NAME_LENGTH) {
    return {
      ok: false,
      error: `Product name must be at most ${MAX_PRODUCT_NAME_LENGTH} characters.`,
    };
  }

  const parsedAmount =
    typeof amount === 'number' ? amount : typeof amount === 'string' ? Number(amount) : NaN;

  if (!Number.isFinite(parsedAmount) || !Number.isInteger(parsedAmount)) {
    return { ok: false, error: 'Amount must be an integer (IDR).' };
  }
  if (parsedAmount < MIN_AMOUNT_IDR || parsedAmount > MAX_AMOUNT_IDR) {
    return {
      ok: false,
      error: `Amount must be between Rp${MIN_AMOUNT_IDR.toLocaleString('id-ID')} and Rp${MAX_AMOUNT_IDR.toLocaleString('id-ID')}.`,
    };
  }

  return { ok: true, productName: trimmed, amount: parsedAmount };
}