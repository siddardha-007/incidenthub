const TONES = {
  default: 'bg-line/50 text-ink-soft',
  brand: 'bg-emerald-50 text-brand',
  danger: 'bg-red-50 text-red-700',
};

export default function StatCard({ label, value, icon: Icon, hint, tone = 'default' }) {
  return (
    <div className="rounded-lg border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-md ${TONES[tone]}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}