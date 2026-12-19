import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Plus, Server, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteService, listServices } from '../api/services.api';
import useFetch from '../hooks/useFetch';
import { Card, PageHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonClass';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { EnvironmentBadge } from '../components/ui/Badges';
import Modal, { ConfirmDialog } from '../components/ui/Modal';
import ServiceFormModal from '../components/services/ServiceFormModal';
import { formatDate } from '../utils/formatters';

function InfoRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

export default function Services() {
  const { data: services, loading, error, reload } = useFetch(listServices);
  const [formState, setFormState] = useState({ open: false, service: null }); // service null = create
  const [viewing, setViewing] = useState(null);
  const [serviceToDelete, setServiceToDelete] = useState(null);

  async function handleDelete() {
    await deleteService(serviceToDelete._id); // 409 "has incidents" message is shown inside the dialog
    toast.success(`${serviceToDelete.name} deleted`);
    setServiceToDelete(null);
    reload();
  }

  function handleSaved() {
    setFormState({ open: false, service: null });
    reload();
  }

  return (
    <>
      <PageHeader
        title="Services"
        description="The software services your incidents are reported against."
        actions={
          <Button onClick={() => setFormState({ open: true, service: null })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New service
          </Button>
        }
      />

      <Card>
        {error && !services ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : loading && !services ? (
          <div className="space-y-3 p-4" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            icon={Server}
            title="No services yet"
            description="Register the services your team runs, then report incidents against them."
            action={
              <Button onClick={() => setFormState({ open: true, service: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New service
              </Button>
            }
          />
        ) : (
          <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr className="border-b border-line">
                  <th className="px-4 py-2.5 font-medium">Service</th>
                  <th className="px-3 py-2.5 font-medium">Environment</th>
                  <th className="px-3 py-2.5 font-medium">Incidents</th>
                  <th className="px-3 py-2.5 font-medium">Created</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {services.map((service) => (
                  <tr key={service._id} className="hover:bg-canvas">
                    <td className="max-w-sm px-4 py-3">
                      <p className="font-medium text-ink">{service.name}</p>
                      {service.description && <p className="mt-0.5 truncate text-xs text-muted">{service.description}</p>}
                    </td>
                    <td className="px-3 py-3">
                      <EnvironmentBadge environment={service.environment} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">
                      <span className="font-semibold text-ink">{service.incidentCount}</span> total · {service.activeIncidentCount} active
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted">{formatDate(service.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(service)}
                          aria-label={`View ${service.name}`}
                          title="View"
                          className="rounded p-1.5 text-muted hover:bg-line/50 hover:text-ink"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormState({ open: true, service })}
                          aria-label={`Edit ${service.name}`}
                          title="Edit"
                          className="rounded p-1.5 text-muted hover:bg-line/50 hover:text-ink"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setServiceToDelete(service)}
                          aria-label={`Delete ${service.name}`}
                          title="Delete"
                          className="rounded p-1.5 text-muted hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ServiceFormModal
        open={formState.open}
        service={formState.service}
        onClose={() => setFormState({ open: false, service: null })}
        onSaved={handleSaved}
      />

      <Modal open={Boolean(viewing)} title={viewing?.name ?? 'Service'} onClose={() => setViewing(null)}>
        {viewing && (
          <>
            {viewing.description && <p className="mb-3 text-sm text-muted">{viewing.description}</p>}
            <dl className="divide-y divide-line">
              <InfoRow label="Environment">
                <EnvironmentBadge environment={viewing.environment} />
              </InfoRow>
              <InfoRow label="Total incidents">{viewing.incidentCount}</InfoRow>
              <InfoRow label="Active incidents">{viewing.activeIncidentCount}</InfoRow>
              <InfoRow label="Created">{formatDate(viewing.createdAt)}</InfoRow>
              <InfoRow label="Last updated">{formatDate(viewing.updatedAt)}</InfoRow>
            </dl>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setViewing(null)}>
                Close
              </Button>
              {viewing.incidentCount > 0 && (
                <Link to={`/incidents?service=${viewing._id}`} className={buttonClass('primary')}>
                  View incidents
                </Link>
              )}
            </div>
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(serviceToDelete)}
        title="Delete service"
        message={`Delete ${serviceToDelete?.name ?? 'this service'}? Services that still have incidents cannot be deleted.`}
        onConfirm={handleDelete}
        onClose={() => setServiceToDelete(null)}
      />
    </>
  );
}