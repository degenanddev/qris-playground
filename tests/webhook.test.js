import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { handleMidtransWebhook } from '../lib/webhook.js';

const KEY = 'sandbox-key';

function sign(body) {
  const input = `${body.order_id}${body.status_code}${body.gross_amount}${KEY}`;
  return createHash('sha512').update(input).digest('hex');
}

const keys = { serverKey: KEY };

describe('handleMidtransWebhook', () => {
  it('processes verified duplicate notifications idempotently', async () => {
    const notification = {
      order_id: 'o-1',
      status_code: '200',
      gross_amount: '10000.00',
      transaction_status: 'settlement',
      signature_key: '',
    };
    notification.signature_key = sign(notification);

    const fetchVerifiedStatus = vi.fn().mockResolvedValue({
      order_id: 'o-1',
      transaction_status: 'settlement',
    });

    const r1 = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);
    const r2 = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r1.normalized_status).toBe('paid');
    expect(r2.normalized_status).toBe('paid');
    expect(r1.signature_matched_key).toBe('server_key');
    expect(fetchVerifiedStatus).toHaveBeenCalledTimes(2);
  });

  it('rejects when signature invalid and API verification fails', async () => {
    const notification = {
      order_id: 'o-2',
      status_code: '200',
      gross_amount: '10000.00',
      signature_key: 'bad',
    };

    const fetchVerifiedStatus = vi.fn().mockRejectedValue(new Error('network'));

    const r = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
  });

  it('rejects a missing signature without calling Midtrans', async () => {
    const notification = { order_id: 'o-3', status_code: '201', gross_amount: '5000.00' };
    const fetchVerifiedStatus = vi.fn();

    const r = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(fetchVerifiedStatus).not.toHaveBeenCalled();
  });

  it('rejects a bad signature even when the order exists in Midtrans', async () => {
    const notification = {
      order_id: 'o-4',
      status_code: '200',
      gross_amount: '5000.00',
      signature_key: 'deadbeef',
    };
    const fetchVerifiedStatus = vi.fn().mockResolvedValue({
      order_id: 'o-4',
      transaction_status: 'settlement',
    });

    const r = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);
    expect(r.ok).toBe(false);
    expect(r.status).toBe(401);
    expect(fetchVerifiedStatus).not.toHaveBeenCalled();
  });

  it('flags a repeated signed notification as duplicate', async () => {
    const notification = {
      order_id: 'o-dup',
      status_code: '200',
      gross_amount: '5000.00',
    };
    notification.signature_key = sign(notification);
    const fetchVerifiedStatus = vi.fn().mockResolvedValue({
      order_id: 'o-dup',
      transaction_status: 'settlement',
    });

    const r1 = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);
    const r2 = await handleMidtransWebhook(notification, keys, fetchVerifiedStatus);
    expect(r1.duplicate).toBe(false);
    expect(r2.duplicate).toBe(true);
    expect(r2.ok).toBe(true);
  });
});