import express from 'express';
import createPayment from '../api/create-payment.js';
import webhook from '../api/midtrans-webhook.js';
import paymentStatus from '../api/payment-status/[orderId].js';

const app = express();
const PORT = Number(process.env.API_PORT || 3001);

app.use(express.json({ limit: '1mb' }));

function wrap(handler) {
  return (req, res) => handler(req, res);
}

app.post('/api/create-payment', wrap(createPayment));
app.post('/api/midtrans-webhook', wrap(webhook));
app.get('/api/payment-status/:orderId', (req, res) => {
  req.query = { ...req.query, orderId: req.params.orderId };
  return paymentStatus(req, res);
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[api] Midtrans API dev server on http://127.0.0.1:${PORT}`);
});