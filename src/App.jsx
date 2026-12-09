import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import StatusBadge from './components/StatusBadge.jsx';
import TestingGuide from './components/TestingGuide.jsx';
import { formatIdr } from './lib/format.js';

const PRESETS = [5000, 10000, 25000, 50000];
const POLL_MS = 3500;

async function apiPost(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

async function apiGet(path) {
  const res = await fetch(path);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function useCountdown(expiryIso) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return useMemo(() => {
    if (!expiryIso) return null;
    const end = new Date(expiryIso).getTime();
    const diff = Math.max(0, end - now);
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return { diff, label: `${m}:${String(s).padStart(2, '0')}` };
  }, [expiryIso, now]);
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const [productName, setProductName] = useState('Sandbox Latte');
  const [amount, setAmount] = useState(10000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [payment, setPayment] = useState(null);
  const [status, setStatus] = useState('pending');

  const countdown = useCountdown(payment?.expiry);

  const reset = useCallback(() => {
    setScreen('home');
    setPayment(null);
    setStatus('pending');
    setError('');
    setLoading(false);
  }, []);

  const generate = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await apiPost('/api/create-payment', {
        productName,
        amount: Number(amount),
      });
      setPayment(data);
      setStatus('pending');
      setScreen('payment');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create payment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (screen !== 'payment' || !payment?.order_id) return undefined;

    let cancelled = false;

    const poll = async () => {
      try {
        const data = await apiGet(`/api/payment-status/${encodeURIComponent(payment.order_id)}`);
        if (cancelled) return;
        setStatus(data.status);
        if (data.status === 'paid') {
          setScreen('success');
        }
      } catch {
        /* keep polling */
      }
    };

    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [screen, payment?.order_id]);

  useEffect(() => {
    if (status === 'expired' && screen === 'payment') {
      /* status updated via poll */
    }
  }, [status, screen]);

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col px-4 py-10 sm:px-6">
      <header className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 ring-1 ring-indigo-400/30">
          <QrCode className="h-6 w-6 text-indigo-300" aria-hidden />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">QRIS Playground</h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          Test Indonesian QRIS payments safely.
        </p>
        <p className="mt-1 text-xs font-medium text-emerald-400/90">Midtrans Sandbox only — no real charges</p>
      </header>

      <main className="flex flex-1 flex-col gap-6">
        {screen === 'home' ? (
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-panel)] p-6 shadow-xl shadow-black/20">
            <label className="block text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
              Product name
            </label>
            <input
              className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-black/30 px-4 py-3 text-white outline-none ring-indigo-500/0 transition focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/30"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Kopi Susu"
              maxLength={120}
            />

            <label className="mt-5 block text-xs font-medium uppercase tracking-wide text-[var(--color-muted)]">
              Amount (IDR)
            </label>
            <input
              type="number"
              min={1000}
              max={10000000}
              step={1}
              className="mt-2 w-full rounded-xl border border-[var(--color-border)] bg-black/30 px-4 py-3 text-white outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/30"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(p)}
                  className="rounded-lg border border-[var(--color-border)] bg-black/20 px-3 py-1.5 text-xs text-[var(--color-muted)] hover:border-indigo-500/40 hover:text-white"
                >
                  {formatIdr(p)}
                </button>
              ))}
            </div>

            {error ? (
              <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="button"
              disabled={loading}
              onClick={generate}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Generating…
                </>
              ) : (
                'Generate QRIS'
              )}
            </button>
          </section>
        ) : null}

        {screen === 'payment' && payment ? (
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-panel)] p-6 shadow-xl shadow-black/20">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-medium text-white">Scan to pay</h2>
              <StatusBadge status={status} />
            </div>

            <p className="mt-1 text-2xl font-semibold text-white">{formatIdr(payment.amount)}</p>
            <p className="text-sm text-[var(--color-muted)]">{payment.product_name}</p>

            <div className="mx-auto mt-6 max-w-[260px] overflow-hidden rounded-2xl bg-white p-3 shadow-inner">
              <img
                src={payment.qr_code_url}
                alt="QRIS payment QR code"
                className="aspect-square w-full object-contain"
              />
            </div>

            <p className="mt-4 text-center text-xs text-[var(--color-muted)]">
              Use the Midtrans sandbox simulator — not a real wallet scan.
            </p>

            <dl className="mt-6 space-y-2 rounded-xl bg-black/25 p-4 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--color-muted)]">Transaction ID</dt>
                <dd className="truncate font-mono text-white">{payment.transaction_id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--color-muted)]">Order ID</dt>
                <dd className="truncate font-mono text-white">{payment.order_id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--color-muted)]">Expires in</dt>
                <dd className="font-mono text-white">
                  {countdown ? countdown.label : '—'}
                  {countdown?.diff === 0 ? ' (expired)' : ''}
                </dd>
              </div>
            </dl>

            <details className="mt-4 text-xs text-[var(--color-muted)]">
              <summary className="cursor-pointer text-indigo-300/90">QR image URL (for simulator)</summary>
              <p className="mt-2 break-all rounded-lg bg-black/30 p-2 font-mono text-[10px] text-white/80">
                {payment.qr_code_url}
              </p>
            </details>

            <button
              type="button"
              onClick={reset}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-black/20 py-3 text-sm text-white hover:bg-black/40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Cancel / start over
            </button>
          </section>
        ) : null}

        {screen === 'success' && payment ? (
          <section className="rounded-2xl border border-emerald-500/30 bg-[var(--color-panel)] p-8 text-center shadow-xl shadow-black/20">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" aria-hidden />
            <h2 className="mt-4 text-xl font-semibold text-white">Payment successful</h2>
            <p className="mt-2 text-sm text-[var(--color-muted)]">Sandbox settlement received from Midtrans.</p>

            <div className="mt-6 space-y-2 rounded-xl bg-black/25 p-4 text-left text-sm">
              <p>
                <span className="text-[var(--color-muted)]">Amount: </span>
                <span className="font-medium text-white">{formatIdr(payment.amount)}</span>
              </p>
              <p>
                <span className="text-[var(--color-muted)]">Product: </span>
                <span className="text-white">{payment.product_name}</span>
              </p>
              <p className="break-all font-mono text-xs text-white/90">{payment.transaction_id}</p>
            </div>

            <button
              type="button"
              onClick={reset}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-black hover:bg-emerald-400"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
              Create another payment
            </button>
          </section>
        ) : null}

        <TestingGuide />
      </main>

      <footer className="mt-10 text-center text-[10px] text-[var(--color-muted)]">
        Powered by Midtrans Core API · QRIS acquirer: GoPay (sandbox)
      </footer>
    </div>
  );
}