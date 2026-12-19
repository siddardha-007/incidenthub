import { Link } from 'react-router-dom';
import { Activity, Check, Flame, Inbox, Layers, Plus, Server, Timer } from 'lucide-react';
import { getDashboardStats } from '../api/dashboard.api';
import useFetch from '../hooks/useFetch';
import { Card, CardHeader, PageHeader } from '../components/ui/Card';
import { buttonClass } from '../components/ui/buttonClass';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { EnvironmentBadge, SeverityBadge, StatusBadge } from '../components/ui/Badges';
import StatCard from '../components/dashboard/StatCard';
import { DistributionChart, TrendChart } from '../components/dashboard/Charts';
import { SEVERITY_COLORS, STATUS_COLORS } from '../utils/constants';
import { formatDate, formatResolutionTime } from '../utils/formatters';

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

function RecentIncidentsTable({ incidents }) {
  if (incidents.length === 0) return <p className="px-5 py-8 text-center text-sm text-muted">No incidents yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-muted">
          <tr className="border-b border-line">
            <th className="px-5 py-2.5 font-medium">Incident</th>
            <th className="px-3 py-2.5 font-medium">Severity</th>
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-5 py-2.5 font-medium">Created</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {incidents.map((incident) => (
            <tr key={incident._id}>
              <td className="px-5 py-3">
                <Link to={`/incidents/${incident._id}`} className="font-medium text-ink hover:text-brand">
                  {incident.title}
                </Link>
                <p className="mt-0.5 text-xs text-muted">
                  <span className="font-mono">{incident.incidentRef}</span> · {incident.service?.name ?? '—'}
                </p>
              </td>
              <td className="px-3 py-3">
                <SeverityBadge severity={incident.severity} />
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={incident.status} />
              </td>
              <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDate(incident.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const { data: stats, loading, error, reload } = useFetch(getDashboardStats);

  const header = (
    <PageHeader
      title="Overview"
      description="Your incident activity at a glance."
      actions={
        <Link to="/incidents/new" className={buttonClass('primary')}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New incident
        </Link>
      }
    />
  );

  if (loading && !stats) {
    return (
      <>
        {header}
        <DashboardSkeleton />
      </>
    );
  }
  if (error && !stats) {
    return (
      <>
        {header}
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const { summary } = stats;
  const hasNoServices = summary.totalServices === 0;

  return (
    <>
      {header}

      <div className="space-y-6">
        <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total incidents" value={summary.totalIncidents} icon={Layers} />
          <StatCard label="Active incidents" value={summary.activeIncidents} icon={Activity} hint="Not yet resolved" />
          <StatCard
            label="Critical active"
            value={summary.criticalActiveIncidents}
            icon={Flame}
            tone={summary.criticalActiveIncidents > 0 ? 'danger' : 'default'}
            hint="Critical and not resolved"
          />
          <StatCard label="Resolved" value={summary.resolvedIncidents} icon={Check} tone="brand" />
          <StatCard label="Services" value={summary.totalServices} icon={Server} />
          <StatCard
            label="Avg. resolution time"
            value={formatResolutionTime(summary.averageResolutionTimeHours)}
            icon={Timer}
            hint={summary.resolvedIncidents === 0 ? 'No resolved incidents yet' : 'From creation to resolution'}
          />
        </section>

        {summary.totalIncidents === 0 ? (
          <Card>
            <EmptyState
              icon={Inbox}
              title="No incidents reported yet"
              description={
                hasNoServices
                  ? 'Start by registering a service, then report incidents against it.'
                  : 'Report your first incident to start tracking its lifecycle.'
              }
              action={
                hasNoServices ? (
                  <Link to="/services" className={buttonClass('primary')}>
                    <Server className="h-4 w-4" aria-hidden="true" />
                    Create a service
                  </Link>
                ) : (
                  <Link to="/incidents/new" className={buttonClass('primary')}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Report an incident
                  </Link>
                )
              }
            />
          </Card>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader title="Incident activity" description="Incidents created per day, last 7 days (UTC)" />
                <div className="p-4">
                  <TrendChart data={stats.incidentTrend} />
                </div>
              </Card>
              <Card>
                <CardHeader title="By severity" />
                <div className="p-4">
                  <DistributionChart
                    data={stats.incidentsBySeverity}
                    nameKey="severity"
                    colors={SEVERITY_COLORS}
                    label="Bar chart of incidents by severity"
                  />
                </div>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Card>
                <CardHeader title="By status" />
                <div className="p-4">
                  <DistributionChart
                    data={stats.incidentsByStatus}
                    nameKey="status"
                    colors={STATUS_COLORS}
                    label="Bar chart of incidents by status"
                  />
                </div>
              </Card>
              <Card className="lg:col-span-2">
                <CardHeader title="Critical incidents needing attention" description="Critical and not yet resolved" />
                {stats.criticalIncidents.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-muted">No critical incidents are active.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {stats.criticalIncidents.map((incident) => (
                      <li key={incident._id} className="flex items-center justify-between gap-3 px-5 py-3">
                        <div className="min-w-0">
                          <Link to={`/incidents/${incident._id}`} className="block truncate text-sm font-medium hover:text-brand">
                            {incident.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted">
                            <span className="font-mono">{incident.incidentRef}</span> · {incident.service?.name ?? '—'} ·{' '}
                            {formatDate(incident.createdAt)}
                          </p>
                        </div>
                        <StatusBadge status={incident.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader
                  title="Recent incidents"
                  action={
                    <Link to="/incidents" className="text-sm font-medium text-brand hover:underline">
                      View all
                    </Link>
                  }
                />
                <RecentIncidentsTable incidents={stats.recentIncidents} />
              </Card>
              <Card>
                <CardHeader title="Incidents by service" />
                {stats.serviceIncidentCounts.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-muted">No services registered.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {stats.serviceIncidentCounts.map((row) => (
                      <li key={row.serviceId} className="flex items-center justify-between gap-3 px-5 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{row.name}</p>
                          <div className="mt-1">
                            <EnvironmentBadge environment={row.environment} />
                          </div>
                        </div>
                        <div className="text-right text-xs text-muted">
                          <p>
                            <span className="text-sm font-semibold text-ink">{row.totalIncidents}</span> total
                          </p>
                          <p>{row.activeIncidents} active</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </>
  );
}