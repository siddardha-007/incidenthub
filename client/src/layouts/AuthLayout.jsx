import Brand from '../components/ui/Brand';
import { SeverityBadge, StatusBadge } from '../components/ui/Badges';

const SAMPLE_STEPS = [
  { label: 'Reported', color: 'bg-red-500' },
  { label: 'Investigating', color: 'bg-amber-500' },
  { label: 'Resolved with notes', color: 'bg-emerald-500' },
];

export default function AuthLayout({ title, subtitle, footer, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          <Brand />
          <h1 className="mt-10 text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        </div>
      </div>

      <aside className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <Brand light />

        <div>
          <h2 className="text-3xl font-semibold tracking-tight">Track incidents. Resolve faster.</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
            Report incidents, follow every status change and keep a clear record of root causes and resolutions for your
            engineering team.
          </p>

          {/* Static, decorative preview of an incident card */}
          <div className="mt-10 max-w-md rounded-lg border border-white/10 bg-white/5 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-olive">Example incident</p>
            <p className="mt-2 text-sm font-medium">Payment API returning HTTP 500 errors</p>
            <div className="mt-3 flex items-center gap-2">
              <SeverityBadge severity="Critical" />
              <StatusBadge status="Investigating" />
            </div>
            <ol className="mt-5 space-y-3 border-l border-white/15 pl-4">
              {SAMPLE_STEPS.map((step) => (
                <li key={step.label} className="relative text-xs text-white/70">
                  <span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${step.color}`} aria-hidden="true" />
                  {step.label}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <p className="text-xs text-white/40">Manual incident management for software teams.</p>
      </aside>
    </div>
  );
}