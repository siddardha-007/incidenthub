import { Activity } from 'lucide-react';

export default function Brand({ light = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-white">
        <Activity className="h-4.5 w-4.5" aria-hidden="true" />
      </span>
      <span className={`text-lg font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>IncidentHub</span>
    </div>
  );
}