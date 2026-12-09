import { ChevronDown, ExternalLink, Shield } from 'lucide-react';
import { useState } from 'react';

const SIMULATOR_URL = 'https://simulator.sandbox.midtrans.com/openapi/qris/index';

export default function TestingGuide() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-panel)]/80 backdrop-blur">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Shield className="h-4 w-4 text-[var(--color-accent-soft)]" aria-hidden />
          Sandbox testing guide
        </div>
        <ChevronDown
          className={`h-4 w-4 text-[var(--color-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open ? (
        <div className="space-y-4 border-t border-[var(--color-border)] px-5 py-4 text-sm text-[var(--color-muted)]">
          <ol className="list-decimal space-y-2 pl-5">
            <li>Enter a product name and amount, then tap <strong className="text-white">Generate QRIS</strong>.</li>
            <li>
              Open the official Midtrans QRIS simulator{' '}
              <a
                href={SIMULATOR_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[var(--color-accent-soft)] hover:underline"
              >
                simulator.sandbox.midtrans.com
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
              .
            </li>
            <li>
              Paste the <strong className="text-white">QR code image URL</strong> from this app into the
              simulator and complete payment (GoPay or another QRIS test issuer).
            </li>
            <li>Midtrans sends an HTTP notification to your deployment webhook; this UI also polls status.</li>
            <li>When Midtrans reports <code className="text-white">settlement</code>, the screen shows Paid.</li>
          </ol>
          <p className="rounded-lg bg-black/30 px-3 py-2 text-xs leading-relaxed">
            No real money is charged. You do not need to scan with a real GoPay wallet — the simulator is
            enough. Server keys stay on the backend only.
          </p>
        </div>
      ) : null}
    </div>
  );
}