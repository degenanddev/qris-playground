export function formatIdr(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 'Rp—';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}