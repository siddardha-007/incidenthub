import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/user.model.js';
import { Service } from '../src/models/service.model.js';
import { Incident } from '../src/models/incident.model.js';
import { generateIncidentRef } from '../src/utils/helpers.js';

// Local demonstration credentials only.
const DEMO_USER = { name: 'Demo Engineer', email: 'demo@incidenthub.dev', password: 'Demo@12345' };

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const SERVICES = [
  { name: 'Authentication Service', environment: 'Production', description: 'Handles login, JWT issuing and SSO for all products.' },
  { name: 'Payment API', environment: 'Production', description: 'Checkout, refunds and payment provider webhooks.' },
  { name: 'Database Service', environment: 'Production', description: 'Primary MongoDB cluster and read replicas.' },
  { name: 'Notification Service', environment: 'Staging', description: 'Email, SMS and push notification delivery.' },
  { name: 'API Gateway', environment: 'Production', description: 'Public entry point: routing, rate limiting and TLS.' },
];

// hoursAgo = when it was reported. Each step moves the status forward `afterMinutes` later.
const INCIDENTS = [
  { service: 'Payment API', title: 'Checkout requests failing with HTTP 500', severity: 'Critical', hoursAgo: 3,
    description: 'Roughly 40% of checkout calls return HTTP 500 since the last deployment.',
    steps: [{ to: 'Investigating', afterMinutes: 15, note: 'On-call engineer is reviewing logs.' }] },
  { service: 'Authentication Service', title: 'Login requests timing out for EU users', severity: 'Critical', hoursAgo: 20,
    description: 'EU users see 30s timeouts on /login. US traffic is unaffected.', steps: [] },
  { service: 'Database Service', title: 'Connection pool exhaustion causing timeouts', severity: 'High', hoursAgo: 30,
    description: 'Application pods report "connection pool timeout" during peak hours.',
    rootCause: 'Pool size was too small after traffic growth.',
    steps: [{ to: 'Investigating', afterMinutes: 25 }, { to: 'Monitoring', afterMinutes: 90, note: 'Pool size increased, watching metrics.' }] },
  { service: 'API Gateway', title: 'Elevated p95 latency on public API', severity: 'High', hoursAgo: 52,
    description: 'p95 latency rose from 300ms to 1.8s across all routes.',
    steps: [{ to: 'Investigating', afterMinutes: 20 }, { to: 'Monitoring', afterMinutes: 60, note: 'Cache warmed, latency recovering.' }] },
  { service: 'Notification Service', title: 'Email notifications delayed by more than 30 minutes', severity: 'Medium', hoursAgo: 8,
    description: 'Queue depth keeps growing in staging; emails arrive late.', steps: [] },
  { service: 'Notification Service', title: 'SMS provider returning intermittent 503 errors', severity: 'Medium', hoursAgo: 70,
    description: 'About 5% of SMS sends fail with 503 from the provider.',
    steps: [{ to: 'Investigating', afterMinutes: 30, note: 'Opened a ticket with the provider.' }] },
  { service: 'API Gateway', title: 'Rate limiter blocking legitimate partner traffic', severity: 'Low', hoursAgo: 100,
    description: 'A partner reports occasional 429 responses below their agreed quota.', steps: [] },
  { service: 'Payment API', title: 'Duplicate payment webhooks being processed', severity: 'High', hoursAgo: 140,
    description: 'Some payment events are processed twice, creating duplicate ledger entries.',
    rootCause: 'Webhook handler was not idempotent when the provider retried deliveries.',
    steps: [{ to: 'Investigating', afterMinutes: 20 }, { to: 'Resolved', afterMinutes: 180, note: 'Added idempotency keys and cleaned up duplicate entries.' }] },
  { service: 'Authentication Service', title: 'JWT signing key rotation failed in production', severity: 'Critical', hoursAgo: 26,
    description: 'New tokens are rejected by downstream services after the scheduled key rotation.',
    rootCause: 'Downstream services cached the old public key.',
    steps: [{ to: 'Investigating', afterMinutes: 10 }, { to: 'Resolved', afterMinutes: 150, note: 'Rolled back to previous key and added key-cache invalidation.' }] },
  { service: 'Database Service', title: 'Replica lag above 60 seconds on reporting replica', severity: 'Medium', hoursAgo: 60,
    description: 'Reporting dashboards show stale data because the replica is lagging.',
    rootCause: 'A long-running analytics query saturated the replica.',
    steps: [{ to: 'Investigating', afterMinutes: 40 }, { to: 'Monitoring', afterMinutes: 120 }, { to: 'Resolved', afterMinutes: 240, note: 'Query optimized and replica caught up.' }] },
  { service: 'API Gateway', title: 'TLS certificate expiring on API domain', severity: 'High', hoursAgo: 120,
    description: 'Monitoring flagged the production certificate expiring within 48 hours.',
    rootCause: 'Auto-renewal job had silently failed for two weeks.',
    steps: [{ to: 'Investigating', afterMinutes: 15 }, { to: 'Resolved', afterMinutes: 75, note: 'Certificate renewed manually, renewal job repaired.' }] },
  { service: 'Payment API', title: 'Refund endpoint returning stale balances', severity: 'Medium', hoursAgo: 160,
    description: 'Customers see old balances for several minutes after a refund.',
    rootCause: 'Read model was updated asynchronously without cache invalidation.',
    steps: [{ to: 'Investigating', afterMinutes: 30 }, { to: 'Resolved', afterMinutes: 300, note: 'Cache invalidated on refund completion.' }] },
  { service: 'Notification Service', title: 'Push notification queue backlog', severity: 'Low', hoursAgo: 336,
    description: 'Push messages are delivered with a delay of up to 20 minutes.',
    rootCause: 'Worker concurrency was set too low.',
    steps: [{ to: 'Investigating', afterMinutes: 60 }, { to: 'Resolved', afterMinutes: 360, note: 'Increased worker concurrency from 2 to 8.' }] },
  { service: 'Database Service', title: 'Production deployment failure after schema migration', severity: 'High', hoursAgo: 288,
    description: 'Deployment stalled because a migration locked a large collection.',
    rootCause: 'Index build ran in the foreground during peak traffic.',
    steps: [{ to: 'Investigating', afterMinutes: 20 }, { to: 'Resolved', afterMinutes: 140, note: 'Migration moved to an off-peak window with a background build.' }] },
  { service: 'Authentication Service', title: 'Password reset emails not delivered', severity: 'Medium', hoursAgo: 200,
    description: 'Users report that password reset emails never arrive.',
    rootCause: 'Sender domain SPF record was missing the new mail provider.',
    steps: [{ to: 'Investigating', afterMinutes: 30 }, { to: 'Resolved', afterMinutes: 200, note: 'SPF record updated and delivery verified.' }] },
  { service: 'API Gateway', title: 'Spike of 429 errors after deployment', severity: 'High', hoursAgo: 90,
    description: 'Error rate spiked after a gateway config change. Resolved once, then it came back.',
    rootCause: 'Rate-limit configuration applied per pod instead of globally.',
    steps: [
      { to: 'Investigating', afterMinutes: 20 },
      { to: 'Resolved', afterMinutes: 100, note: 'Reverted the rate-limit config.' },
      { to: 'Open', afterMinutes: 600, note: 'Issue reappeared after the next release.' },
      { to: 'Investigating', afterMinutes: 30 },
    ] },
];

// Builds status, resolvedAt and the activity history from the list of steps.
function buildIncident(spec, serviceIdByName, userId) {
  const createdAt = new Date(Date.now() - spec.hoursAgo * HOUR);
  let status = 'Open';
  let resolvedAt = null;
  let resolutionNotes = '';
  let lastTime = createdAt.getTime();

  const activityHistory = [
    { action: 'Incident reported', newStatus: 'Open', performedBy: userId, timestamp: createdAt },
  ];

  for (const step of spec.steps) {
    lastTime += step.afterMinutes * MINUTE;
    const timestamp = new Date(lastTime);
    const isResolving = step.to === 'Resolved';
    const isReopening = status === 'Resolved' && step.to === 'Open';

    activityHistory.push({
      action: isResolving ? 'Incident resolved' : isReopening ? 'Incident reopened' : 'Status changed',
      previousStatus: status,
      newStatus: step.to,
      performedBy: userId,
      note: step.note ?? '',
      timestamp,
    });

    if (isResolving) { resolvedAt = timestamp; resolutionNotes = step.note; }
    if (isReopening) { resolvedAt = null; resolutionNotes = ''; }
    status = step.to;
  }

  return {
    incidentRef: generateIncidentRef(),
    title: spec.title,
    description: spec.description,
    service: serviceIdByName[spec.service],
    severity: spec.severity,
    status,
    rootCause: spec.rootCause ?? '',
    resolutionNotes,
    reportedBy: userId,
    resolvedAt,
    activityHistory,
    createdAt,
    updatedAt: new Date(lastTime),
  };
}

async function main() {
  if (config.isProduction) {
    throw new Error('Refusing to seed: NODE_ENV is "production".');
  }

  await connectDB();
  const dbName = mongoose.connection.name;
  if (/prod/i.test(dbName)) {
    throw new Error(`Refusing to seed database "${dbName}" because its name looks like production.`);
  }

  // Only the demo user's own data is replaced. Other users are never touched.
  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
  let user = await User.findOne({ email: DEMO_USER.email });
  if (user) {
    await Incident.deleteMany({ reportedBy: user._id });
    await Service.deleteMany({ owner: user._id });
    await User.updateOne({ _id: user._id }, { password: passwordHash });
  } else {
    user = await User.create({ name: DEMO_USER.name, email: DEMO_USER.email, password: passwordHash });
  }

  const serviceIdByName = {};
  for (const data of SERVICES) {
    const service = await Service.create({ ...data, owner: user._id });
    serviceIdByName[service.name] = service._id;
  }

  for (const spec of INCIDENTS) {
    await Incident.create(buildIncident(spec, serviceIdByName, user._id));
  }

  console.log(`Seeded database "${dbName}": ${SERVICES.length} services, ${INCIDENTS.length} incidents.`);
  console.log(`Demo login -> email: ${DEMO_USER.email}  password: ${DEMO_USER.password}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());