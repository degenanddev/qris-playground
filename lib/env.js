function isTruthyProduction(value) {
  if (value === undefined || value === null || value === '') return false;
  const v = String(value).trim().toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

/**
 * @returns {{ serverKey: string, clientKey: string, signatureKey: string }}
 */
export function getMidtransConfig() {
  if (isTruthyProduction(process.env.MIDTRANS_IS_PRODUCTION)) {
    throw new Error(
      'MIDTRANS_IS_PRODUCTION must be false. This playground only runs in Midtrans Sandbox.',
    );
  }

  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim() || '';
  const clientKey = process.env.MIDTRANS_CLIENT_KEY?.trim() || '';
  const signatureKey = process.env.MIDTRANS_SIGNATURE_KEY?.trim() || '';

  if (!serverKey) {
    throw new Error('MIDTRANS_SERVER_KEY is not configured.');
  }

  return { serverKey, clientKey, signatureKey };
}

export function assertSandboxOnly() {
  if (isTruthyProduction(process.env.MIDTRANS_IS_PRODUCTION)) {
    throw new Error('Production mode is disabled for QRIS Playground.');
  }
}