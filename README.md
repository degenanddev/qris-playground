# QRIS Playground

A polished **sandbox-only** playground for testing Indonesian **QRIS** payments with [Midtrans Core API](https://docs.midtrans.com/reference/qris). No real money is ever charged.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | JavaScript, React, Vite, Tailwind CSS v4, lucide-react |
| Backend | Node.js serverless handlers under `/api` (Vercel), [`midtrans-client`](https://www.npmjs.com/package/midtrans-client) |
| Deploy | Vercel (static `dist` + `/api/*`) |

## Features

- Create QRIS charges (`payment_type: qris`, acquirer `gopay`)
- Display QR image from Midtrans `actions` (`generate-qr-code` / `generate-qr-code-v2`)
- Poll payment status via Midtrans Get Status API
- Webhook handler with signature verification + SDK `notification()` re-fetch
- In-app sandbox testing guide + Midtrans QRIS simulator link

## Local setup

```bash
npm install
cp .env.example .env
# Fill keys from Midtrans Dashboard → Settings → Access Keys (Sandbox)
```

**Environment variables** (see `.env.example`):

```env
MIDTRANS_SERVER_KEY=
MIDTRANS_CLIENT_KEY=
MIDTRANS_SIGNATURE_KEY=
MIDTRANS_IS_PRODUCTION=false
```

| Variable | Required | Notes |
| --- | --- | --- |
| `MIDTRANS_SERVER_KEY` | Yes | Authorizes Core API calls (server only). |
| `MIDTRANS_CLIENT_KEY` | Recommended | Not exposed to the browser in this app; kept for SDK init parity. |
| `MIDTRANS_SIGNATURE_KEY` | Recommended | **Signature Secret Key** for webhook verification ([Access Keys](https://docs.midtrans.com/docs/access-keys)). Found under **Settings → Access Keys → Sandbox**. If unset, webhooks are verified with the server key only (legacy). |
| `MIDTRANS_IS_PRODUCTION` | Yes | **Must** be `false`. The server refuses to run otherwise. |

Never commit `.env` or expose server/signature keys to the frontend.

### Run locally

```bash
npm run dev
```

- Vite UI: `http://localhost:5173` (proxies `/api` to the local API server)
- API-only dev server: `http://127.0.0.1:3001`

### Tests & build

```bash
npm test
npm run build
```

### Live sandbox smoke test (optional)

After `.env` has valid sandbox keys:

```bash
npm run smoke
```

This creates one QRIS charge and prints the QR URL. Finish payment in the [QRIS sandbox simulator](https://simulator.sandbox.midtrans.com/v2/qris/index).

## Deploy on Vercel

1. Import this repository in Vercel.
2. **Framework preset:** Vite (or use the included `vercel.json`).
3. **Build command:** `npm run build`
4. **Output directory:** `dist`
5. Set environment variables in the Vercel project (Sandbox keys only):

   - `MIDTRANS_SERVER_KEY`
   - `MIDTRANS_CLIENT_KEY`
   - `MIDTRANS_SIGNATURE_KEY` (Signature Secret Key, Sandbox)
   - `MIDTRANS_IS_PRODUCTION` = `false`

6. In [Midtrans Dashboard](https://dashboard.midtrans.com/) → **Settings → Configuration → Payment Notification URL**, set:

   ```text
   https://<your-vercel-deployment>/api/midtrans-webhook
   ```

   Use your production deployment URL or a stable preview URL while testing.

## API

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/create-payment` | Body: `{ "productName", "amount" }` — creates QRIS charge |
| `GET` | `/api/payment-status/:orderId` | Normalized status: `pending` \| `paid` \| `expired` \| `failed` |
| `POST` | `/api/midtrans-webhook` | Midtrans HTTP(S) notification endpoint |

## Sandbox testing flow

1. Generate a QRIS in the UI.
2. Open [QRIS Open API Simulator](https://simulator.sandbox.midtrans.com/v2/qris/index).
3. Paste the **QR code image URL** from the payment screen (or expand “QR image URL”).
4. Complete payment in the simulator (GoPay or another test issuer).
5. Midtrans notifies `/api/midtrans-webhook`; the UI also polls until status is **Paid**.

You do **not** need a real GoPay scan or real funds.

## Midtrans parameters verified

Documentation consulted during implementation:

| Topic | Doc |
| --- | --- |
| QRIS charge request/response, `actions`, `transaction_status` | [QRIS reference](https://docs.midtrans.com/reference/qris) |
| QRIS `acquirer` object | [QRIS object](https://docs.midtrans.com/reference/qris-object) |
| Sandbox base URL `https://api.sandbox.midtrans.com/v2/charge` | [Sandbox testing](https://docs.midtrans.com/reference/testing-bi-snap-on-sandbox-environment) |
| Get Status `GET /v2/{order_id}/status` | [Get Status](https://docs.midtrans.com/docs/get-status-api-requests) |
| `transaction_status` values | [Transaction status](https://docs.midtrans.com/reference/transaction-status) |
| Webhook `signature_key` = `SHA512(order_id+status_code+gross_amount+SignatureSecretKey)` | [Access Keys](https://docs.midtrans.com/docs/access-keys), [HTTP Notification](https://docs.midtrans.com/docs/https-notification-webhooks) |
| SDK `transaction.notification()` | [midtrans-client README](https://www.npmjs.com/package/midtrans-client) |

**Charge body used:**

```json
{
  "payment_type": "qris",
  "transaction_details": { "order_id": "…", "gross_amount": 10000 },
  "qris": { "acquirer": "gopay" }
}
```

**Note on expiry:** The QRIS charge example in the docs lists `actions` and `transaction_time` but does not always include `expiry_time`. This app uses `expiry_time` when Midtrans returns it; otherwise it shows a countdown of **15 minutes** from `transaction_time` (display-only).

## Webhook idempotency (no database)

The webhook handler:

1. Rejects the notification with HTTP `401` unless `signature_key` matches `SHA512(order_id+status_code+gross_amount+key)` using `MIDTRANS_SIGNATURE_KEY` when set, or `MIDTRANS_SERVER_KEY` for backward compatibility. Only then does it re-fetch status from Midtrans (Get Status). Structured logs record `signature_matched_key` as `signature_key` or `server_key` (never the secret).
2. Returns HTTP `200` after successful verification (per Midtrans guidance).
3. Does **not** persist orders server-side. **Midtrans Get Status** is the source of truth; the UI polls `/api/payment-status/:orderId`.

Duplicate `settlement` webhooks are safe because there are no server-side fulfillment side effects. The response includes a best-effort `duplicate: true/false` flag backed by an in-memory set per warm serverless instance (informational only). Without a datastore, the handler cannot reliably dedupe webhooks for future features (email, inventory).

## Known limits

- Sandbox keys required for create/status/smoke; unit tests mock Midtrans.
- No persistent order history.
- QR expiry countdown may be approximate if Midtrans omits `expiry_time`.
- Midtrans may send notifications out of order; always trust Get Status / `notification()` over a single payload.

## License

MIT — use at your own risk for sandbox testing only.