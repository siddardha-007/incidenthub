// Values below must match the backend exactly (server/src/constants/index.js).
export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const STATUSES = ['Open', 'Investigating', 'Monitoring', 'Resolved'];
export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];

export const PAGE_SIZE = 10;
export const TOKEN_KEY = 'incidenthub_token';
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Valid next actions per status (mirrors the backend STATUS_TRANSITIONS map).
export const STATUS_ACTIONS = {
  Open: [{ to: 'Investigating', label: 'Start investigation' }],
  Investigating: [
    { to: 'Monitoring', label: 'Start monitoring' },
    { to: 'Resolved', label: 'Resolve incident' },
  ],
  Monitoring: [
    { to: 'Investigating', label: 'Resume investigation' },
    { to: 'Resolved', label: 'Resolve incident' },
  ],
  Resolved: [{ to: 'Open', label: 'Reopen incident' }],
};

export const SEVERITY_STYLES = {
  Critical: { badge: 'bg-red-50 text-red-800 ring-red-600/20', dot: 'bg-red-600' },
  High: { badge: 'bg-orange-50 text-orange-800 ring-orange-600/20', dot: 'bg-orange-600' },
  Medium: { badge: 'bg-amber-50 text-amber-800 ring-amber-600/20', dot: 'bg-amber-500' },
  Low: { badge: 'bg-sky-50 text-sky-800 ring-sky-600/20', dot: 'bg-sky-600' },
};

export const STATUS_STYLES = {
  Open: { badge: 'bg-red-50 text-red-800 ring-red-600/20', dot: 'bg-red-600' },
  Investigating: { badge: 'bg-amber-50 text-amber-800 ring-amber-600/20', dot: 'bg-amber-500' },
  Monitoring: { badge: 'bg-sky-50 text-sky-800 ring-sky-600/20', dot: 'bg-sky-600' },
  Resolved: { badge: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20', dot: 'bg-emerald-600' },
};

export const ENVIRONMENT_STYLES = {
  Production: 'bg-ink text-white ring-ink',
  Staging: 'bg-olive/20 text-ink ring-olive/40',
  Development: 'bg-line/60 text-muted ring-line',
};

// Hex colors for charts
export const SEVERITY_COLORS = { Critical: '#b91c1c', High: '#c2410c', Medium: '#b45309', Low: '#0369a1' };
export const STATUS_COLORS = { Open: '#b91c1c', Investigating: '#b45309', Monitoring: '#0369a1', Resolved: '#047c58' };