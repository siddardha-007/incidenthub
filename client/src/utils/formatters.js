export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// The backend groups the 7-day trend by UTC day ("YYYY-MM-DD"), so label it in UTC too.
export function formatTrendDate(dateString) {
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// averageResolutionTimeHours is null when no incident has been resolved yet.
export function formatResolutionTime(hours) {
  if (hours === null || hours === undefined) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 48) return `${hours.toFixed(1)} hrs`;
  return `${(hours / 24).toFixed(1)} days`;
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// Turns any Axios error into a safe, readable message (never a raw JS error).
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response) {
    const { message, errors } = error.response.data ?? {};
    if (Array.isArray(errors) && errors.length > 0) return errors.map((e) => e.message).join('. ');
    return message || fallback;
  }
  if (error?.request) {
    return 'Cannot reach the server. Check your connection and that the backend is running.';
  }
  return fallback;
}

// Backend validation errors look like: errors: [{ field: 'title', message: '...' }]
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return Object.fromEntries(list.filter((item) => item.field).map((item) => [item.field, item.message]));
}