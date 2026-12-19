import { Link, useNavigate } from 'react-router-dom';
import { Server } from 'lucide-react';
import toast from 'react-hot-toast';
import { createIncident } from '../api/incidents.api';
import { listServices } from '../api/services.api';
import useFetch from '../hooks/useFetch';
import { Card, PageHeader } from '../components/ui/Card';
import { buttonClass } from '../components/ui/buttonClass';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import IncidentForm from '../components/incidents/IncidentForm';

export default function CreateIncident() {
  const navigate = useNavigate();
  const { data: services, loading, error, reload } = useFetch(listServices);

  async function handleCreate(payload) {
    const incident = await createIncident(payload);
    toast.success(`${incident.incidentRef} created`);
    navigate(`/incidents/${incident._id}`);
  }

  return (
    <>
      <PageHeader title="New incident" description="Describe the problem. New incidents always start as Open." />
      <Card className="max-w-2xl">
        {loading && !services ? (
          <div className="space-y-4 p-6" aria-busy="true">
            <Skeleton className="h-10" />
            <Skeleton className="h-32" />
            <Skeleton className="h-10" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            icon={Server}
            title="Create a service first"
            description="Every incident belongs to a service. Register one before reporting an incident."
            action={
              <Link to="/services" className={buttonClass('primary')}>
                Go to services
              </Link>
            }
          />
        ) : (
          <div className="p-6">
            <IncidentForm mode="create" services={services} onSubmit={handleCreate} onCancel={() => navigate('/incidents')} />
          </div>
        )}
      </Card>
    </>
  );
}