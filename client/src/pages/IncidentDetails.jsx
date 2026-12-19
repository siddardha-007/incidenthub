import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Eye, Pencil, RotateCcw, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteIncident, getIncident } from '../api/incidents.api';
import useFetch from '../hooks/useFetch';
import { Card, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonClass';
import { ErrorState, Skeleton } from '../components/ui/Feedback';
import { EnvironmentBadge, SeverityBadge, StatusBadge } from '../components/ui/Badges';
import { ConfirmDialog } from '../components/ui/Modal';
import ActivityTimeline from '../components/incidents/ActivityTimeline';
import StatusChangeDialog from '../components/incidents/StatusChangeDialog';
import { STATUS_ACTIONS } from '../utils/constants';
import { formatDateTime } from '../utils/formatters';

const ACTION_ICONS = { Investigating: Search, Monitoring: Eye, Resolved: Check, Open: RotateCcw };

function Detail({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

function TextBlock({ title, text, emptyText }) {
  return (
    <Card>
      <CardHeader title={title} />
      <div className="px-5 py-4">
        {text ? <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{text}</p> : <p className="text-sm text-muted">{emptyText}</p>}
      </div>
    </Card>
  );
}

export default function IncidentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: incident, setData: setIncident, loading, error, reload } = useFetch(() => getIncident(id), [id]);
  const [targetStatus, setTargetStatus] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleDelete() {
    await deleteIncident(id);
    toast.success(`${incident.incidentRef} deleted`);
    navigate('/incidents', { replace: true });
  }

  const backLink = (
    <Link to="/incidents" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      Back to incidents
    </Link>
  );

  if (loading && !incident) {
    return (
      <>
        {backLink}
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-32" />
          <div className="grid gap-4 lg:grid-cols-5">
            <Skeleton className="h-64 lg:col-span-3" />
            <Skeleton className="h-64 lg:col-span-2" />
          </div>
        </div>
      </>
    );
  }
  if (error && !incident) {
    return (
      <>
        {backLink}
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const actions = STATUS_ACTIONS[incident.status] ?? [];

  return (
    <>
      {backLink}

      <Card className="mb-4 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-xs text-muted">{incident.incidentRef}</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink">{incident.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
              <span className="text-sm text-muted">
                {incident.service?.name ?? '—'} · Created {formatDateTime(incident.createdAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {actions.map((action) => {
              const Icon = ACTION_ICONS[action.to];
              return (
                <Button key={action.to} variant={action.to === 'Resolved' ? 'primary' : 'secondary'} onClick={() => setTargetStatus(action.to)}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {action.label}
                </Button>
              );
            })}
            <Link to={`/incidents/${incident._id}/edit`} className={buttonClass('secondary')}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Link>
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <TextBlock title="Description" text={incident.description} />
          <TextBlock title="Root cause" text={incident.rootCause} emptyText="Not recorded yet." />
          <TextBlock
            title="Resolution notes"
            text={incident.resolutionNotes}
            emptyText={incident.status === 'Resolved' ? 'No notes recorded.' : 'Added when the incident is resolved.'}
          />
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Details" />
            <dl className="divide-y divide-line px-5">
              <Detail label="Service">
                <span className="inline-flex flex-wrap items-center justify-end gap-2">
                  {incident.service?.name ?? '—'}
                  {incident.service && <EnvironmentBadge environment={incident.service.environment} />}
                </span>
              </Detail>
              <Detail label="Reported by">{incident.reportedBy?.name ?? 'Unknown user'}</Detail>
              <Detail label="Created">{formatDateTime(incident.createdAt)}</Detail>
              <Detail label="Last updated">{formatDateTime(incident.updatedAt)}</Detail>
              {incident.resolvedAt && <Detail label="Resolved">{formatDateTime(incident.resolvedAt)}</Detail>}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Activity" description="Newest first" />
            <div className="px-5 py-4">
              <ActivityTimeline history={incident.activityHistory} />
            </div>
          </Card>
        </div>
      </div>

      <StatusChangeDialog
        open={Boolean(targetStatus)}
        incident={incident}
        targetStatus={targetStatus}
        onClose={() => setTargetStatus(null)}
        onUpdated={(updated) => {
          setIncident(updated); // the backend returns the full updated incident, including history
          setTargetStatus(null);
        }}
        onConflict={reload}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete incident"
        message={`Delete ${incident.incidentRef} and its activity history? This cannot be undone.`}
        onConfirm={handleDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}