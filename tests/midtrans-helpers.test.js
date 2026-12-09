import { describe, expect, it } from 'vitest';
import { extractQrCodeUrl } from '../lib/midtrans.js';

describe('extractQrCodeUrl', () => {
  it('prefers generate-qr-code-v2', () => {
    const url = extractQrCodeUrl({
      actions: [
        { name: 'generate-qr-code', url: 'https://example.com/v1' },
        { name: 'generate-qr-code-v2', url: 'https://example.com/v2' },
      ],
    });
    expect(url).toBe('https://example.com/v2');
  });

  it('falls back to generate-qr-code', () => {
    const url = extractQrCodeUrl({
      actions: [{ name: 'generate-qr-code', url: 'https://example.com/v1' }],
    });
    expect(url).toBe('https://example.com/v1');
  });
});