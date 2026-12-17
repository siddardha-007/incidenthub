export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];

// Higher number = more urgent. Lets us sort by real priority, not alphabetically.
export const SEVERITY_RANK = { Critical: 4, High: 3, Medium: 2, Low: 1 };

export const STATUSES = ['Open', 'Investigating', 'Monitoring', 'Resolved'];

// Key = current status, value = statuses it may move to.
export const STATUS_TRANSITIONS = {
  Open: ['Investigating'],
  Investigating: ['Monitoring', 'Resolved'],
  Monitoring: ['Investigating', 'Resolved'],
  Resolved: ['Open'],
};

export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];