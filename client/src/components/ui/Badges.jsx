import { ENVIRONMENT_STYLES, SEVERITY_STYLES, STATUS_STYLES } from '../../utils/constants';

function Pill({ className, dot, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const style = SEVERITY_STYLES[severity];
  return (
    <Pill className={style?.badge ?? 'bg-line/60 text-muted ring-line'} dot={style?.dot}>
      {severity}
    </Pill>
  );
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status];
  return (
    <Pill className={style?.badge ?? 'bg-line/60 text-muted ring-line'} dot={style?.dot}>
      {status}
    </Pill>
  );
}

export function EnvironmentBadge({ environment }) {
  return <Pill className={ENVIRONMENT_STYLES[environment] ?? 'bg-line/60 text-muted ring-line'}>{environment}</Pill>;
}