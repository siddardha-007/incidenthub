import { Info } from 'lucide-react';
import Button from './Button';

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-brand border-t-transparent ${className}`}
    />
  );
}

export function PageLoader({ fullScreen = false }) {
  return (
    <div className={`flex items-center justify-center ${fullScreen ? 'min-h-screen' : 'py-24'}`}>
      <Spinner className="h-7 w-7" />
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded bg-line/70 ${className}`} aria-hidden="true" />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-line/50 text-olive">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, children }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-lg border border-red-200 bg-red-50/60 px-6 py-12 text-center">
      <Info className="mb-3 h-6 w-6 text-red-700" aria-hidden="true" />
      <h3 className="text-sm font-semibold text-red-900">Something went wrong</h3>
      <p className="mt-1 max-w-md text-sm text-red-800">{message}</p>
      <div className="mt-5 flex items-center gap-2">
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}