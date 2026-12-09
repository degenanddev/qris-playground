import { describe, expect, it } from 'vitest';
import { normalizeTransactionStatus } from '../lib/status.js';

describe('normalizeTransactionStatus', () => {
  it('maps paid states', () => {
    expect(normalizeTransactionStatus('settlement')).toBe('paid');
    expect(normalizeTransactionStatus('capture')).toBe('paid');
  });

  it('maps expired', () => {
    expect(normalizeTransactionStatus('expire')).toBe('expired');
  });

  it('maps failed states', () => {
    expect(normalizeTransactionStatus('deny')).toBe('failed');
    expect(normalizeTransactionStatus('cancel')).toBe('failed');
    expect(normalizeTransactionStatus('failure')).toBe('failed');
  });

  it('defaults to pending', () => {
    expect(normalizeTransactionStatus('pending')).toBe('pending');
    expect(normalizeTransactionStatus(undefined)).toBe('pending');
  });
});