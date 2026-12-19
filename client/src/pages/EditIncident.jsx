import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getIncident, updateIncident } from '../api/incidents.api';
import { listServices } from '../api/services.api';
import useFetch from '../hooks/useFetch';
import { Card, PageHeader } from '../components/ui/Card';
import { buttonClass } from '../components/ui/buttonClass';
import { ErrorState, Skeleton } from '../components/ui/Feedback';
import IncidentForm from '../components/incidents/IncidentForm';

export default function EditIncident() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => Promise.all([getIncident(id), listServices()]), [id]);

  async function handleUpdate(payload) {
    const updated = await updateIncident(id, payload); // PATCH /incidents/:id (status is never sent)
    toast.success(`${updated.incidentRef} updated`);
    navigate(`/incidents/${id}`);
  }

  return (
    <>
      <PageHeader title="Edit incident" description="Update the incident's details. Use the incident page to change its status." />
      <Card className="max-w-2xl">
        {loading && !data ? (
          <div className="space-y-4 p-6" aria-busy="true">
            <Skeleton className="h-10" />
            <Skeleton className="h-32" />
            <Skeleton className="h-10" />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={reload}>
              <Link to="/incidents" className={buttonClass('secondary', 'sm')}>
                Back to incidents
              </Link>
            </ErrorState>
          </div>
        ) : (
          <div className="p-6">
            <IncidentForm
              mode="edit"
              incident={data[0]}
              services={data[1]}
              onSubmit={handleUpdate}
              onCancel={() => navigate(`/incidents/${id}`)}
            />
          </div>
        )}
      </Card>
    </>
  );
}