import { describe, expect, it } from 'vitest';
import { validateCreatePaymentInput } from '../lib/validation.js';
import { MAX_AMOUNT_IDR, MIN_AMOUNT_IDR } from '../lib/constants.js';

describe('validateCreatePaymentInput', () => {
  it('accepts valid input', () => {
    const r = validateCreatePaymentInput('Kopi Susu', 10000);
    expect(r).toEqual({ ok: true, productName: 'Kopi Susu', amount: 10000 });
  });

  it('trims product name', () => {
    const r = validateCreatePaymentInput('  Tea  ', 5000);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.productName).toBe('Tea');
  });

  it('rejects empty name', () => {
    const r = validateCreatePaymentInput('   ', 5000);
    expect(r.ok).toBe(false);
  });

  it('rejects non-integer amount', () => {
    expect(validateCreatePaymentInput('x', 10.5).ok).toBe(false);
    expect(validateCreatePaymentInput('x', 'abc').ok).toBe(false);
  });

  it('enforces amount bounds', () => {
    expect(validateCreatePaymentInput('a', MIN_AMOUNT_IDR - 1).ok).toBe(false);
    expect(validateCreatePaymentInput('a', MAX_AMOUNT_IDR + 1).ok).toBe(false);
    expect(validateCreatePaymentInput('a', MIN_AMOUNT_IDR).ok).toBe(true);
    expect(validateCreatePaymentInput('a', MAX_AMOUNT_IDR).ok).toBe(true);
  });
});