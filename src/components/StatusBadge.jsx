const styles = {
  pending: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  paid: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  expired: 'bg-zinc-500/15 text-zinc-300 ring-zinc-500/30',
  failed: 'bg-red-500/15 text-red-300 ring-red-500/30',
};

const labels = {
  pending: 'Pending',
  paid: 'Paid',
  expired: 'Expired',
  failed: 'Failed',
};

export default function StatusBadge({ status }) {
  const key = styles[status] ? status : 'pending';
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${styles[key]}`}
    >
      {labels[key]}
    </span>
  );
}