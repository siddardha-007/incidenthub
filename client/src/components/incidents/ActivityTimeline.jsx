import { Check, Eye, Plus, RotateCcw, Search } from 'lucide-react';
import { StatusBadge } from '../ui/Badges';
import { formatDateTime } from '../../utils/formatters';

function getEventStyle(entry) {
  if (entry.action === 'Incident reported') return { icon: Plus, className: 'bg-red-50 text-red-700 ring-red-200' };
  if (entry.action === 'Incident reopened') return { icon: RotateCcw, className: 'bg-red-50 text-red-700 ring-red-200' };
  if (entry.newStatus === 'Resolved') return { icon: Check, className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };
  if (entry.newStatus === 'Monitoring') return { icon: Eye, className: 'bg-sky-50 text-sky-700 ring-sky-200' };
  return { icon: Search, className: 'bg-amber-50 text-amber-700 ring-amber-200' };
}

// history = incident.activityHistory: [{ _id, action, previousStatus?, newStatus, performedBy: { _id, name }, note, timestamp }]
export default function ActivityTimeline({ history }) {
  if (!history || history.length === 0) {
    return <p className="text-sm text-muted">No activity recorded yet.</p>;
  }

  // Newest first
  const entries = [...history].reverse();

  return (
    <ol className="relative">
      {entries.map((entry, index) => {
        const { icon: Icon, className } = getEventStyle(entry);
        const isLast = index === entries.length - 1;
        return (
          <li key={entry._id} className="relative flex gap-3 pb-6 last:pb-0">
            {!isLast && <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-line" aria-hidden="true" />}
            <span className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${className}`}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-medium text-ink">{entry.action}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                {entry.previousStatus && (
                  <>
                    <StatusBadge status={entry.previousStatus} />
                    <span aria-label="changed to">→</span>
                  </>
                )}
                <StatusBadge status={entry.newStatus} />
              </div>
              <p className="mt-1.5 text-xs text-muted">
                {entry.performedBy?.name ?? 'Unknown user'} · <time dateTime={entry.timestamp}>{formatDateTime(entry.timestamp)}</time>
              </p>
              {entry.note && (
                <p className="mt-2 whitespace-pre-wrap rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink">
                  {entry.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}