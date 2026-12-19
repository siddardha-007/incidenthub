import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Flame, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { deleteIncident, listIncidents } from '../api/incidents.api';
import { listServices } from '../api/services.api';
import useFetch from '../hooks/useFetch';
import useDebounce from '../hooks/useDebounce';
import { Card, PageHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonClass';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Feedback';
import { Input, Select } from '../components/ui/FormFields';
import { SeverityBadge, StatusBadge } from '../components/ui/Badges';
import { ConfirmDialog } from '../components/ui/Modal';
import Pagination from '../components/ui/Pagination';
import { PAGE_SIZE, SEVERITIES, STATUSES } from '../utils/constants';
import { formatDate } from '../utils/formatters';

const SEVERITY_OPTIONS = SEVERITIES.map((value) => ({ value, label: value }));
const STATUS_OPTIONS = STATUSES.map((value) => ({ value, label: value }));
// Value format "sortBy:order" matches the backend query params sortBy=createdAt|severity, order=asc|desc.
const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'severity:desc', label: 'Severity: most urgent first' },
  { value: 'severity:asc', label: 'Severity: least urgent first' },
];

export default function Incidents() {
  const [searchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    severity: '',
    status: '',
    service: searchParams.get('service') ?? '', // lets the Services page link here
    sort: 'createdAt:desc',
    page: 1,
  });
  const applyDebouncedSearch = useCallback((search) => {
    setFilters((current) => (current.search === search ? current : { ...current, search, page: 1 }));
  }, []);
  useDebounce(searchInput.trim(), 400, applyDebouncedSearch);
  const [incidentToDelete, setIncidentToDelete] = useState(null);

  const { data: services } = useFetch(listServices);
  const { data, loading, error, reload } = useFetch(() => {
    const [sortBy, order] = filters.sort.split(':');
    return listIncidents({
      page: filters.page,
      limit: PAGE_SIZE,
      search: filters.search,
      severity: filters.severity,
      status: filters.status,
      service: filters.service,
      sortBy,
      order,
    });
  }, [filters]);

  const updateFilter = (name) => (event) => {
    const { value } = event.target;
    setFilters((current) => ({ ...current, [name]: value, page: 1 }));
  };

  const hasActiveFilters = Boolean(filters.search || filters.severity || filters.status || filters.service);

  function clearFilters() {
    setSearchInput('');
    setFilters((current) => ({ ...current, search: '', severity: '', status: '', service: '', page: 1 }));
  }

  async function handleDelete() {
    await deleteIncident(incidentToDelete._id); // errors are shown inside the dialog
    toast.success(`${incidentToDelete.incidentRef} deleted`);
    setIncidentToDelete(null);
    // If that was the only row on a later page, step back one page.
    if (data.incidents.length === 1 && filters.page > 1) {
      setFilters((current) => ({ ...current, page: current.page - 1 }));
    } else {
      reload();
    }
  }

  const serviceOptions = (services ?? []).map((service) => ({
    value: service._id,
    label: `${service.name} (${service.environment})`,
  }));
  const incidents = data?.incidents ?? [];

  return (
    <>
      <PageHeader
        title="Incidents"
        description="Search, filter and manage every incident you have reported."
        actions={
          <Link to="/incidents/new" className={buttonClass('primary')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New incident
          </Link>
        }
      />

      <Card>
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-4">
            <Input
              id="incident-search"
              type="search"
              label="Search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Title, description or reference"
              endAdornment={<Search className="mr-2 h-4 w-4 text-olive" aria-hidden="true" />}
            />
          </div>
          <div className="lg:col-span-2">
            <Select id="filter-severity" label="Severity" placeholder="All" options={SEVERITY_OPTIONS} value={filters.severity} onChange={updateFilter('severity')} />
          </div>
          <div className="lg:col-span-2">
            <Select id="filter-status" label="Status" placeholder="All" options={STATUS_OPTIONS} value={filters.status} onChange={updateFilter('status')} />
          </div>
          <div className="lg:col-span-2">
            <Select id="filter-service" label="Service" placeholder="All" options={serviceOptions} value={filters.service} onChange={updateFilter('service')} />
          </div>
          <div className="lg:col-span-2">
            <Select id="sort" label="Sort by" options={SORT_OPTIONS} value={filters.sort} onChange={updateFilter('sort')} />
          </div>
          {hasActiveFilters && (
            <div className="sm:col-span-2 lg:col-span-12">
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          )}
        </div>

        {error && !data ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : loading && !data ? (
          <div className="space-y-3 p-4" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : incidents.length === 0 ? (
          hasActiveFilters ? (
            <EmptyState
              icon={Search}
              title="No incidents match your filters"
              description="Try a different search term or clear the filters."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Flame}
              title="No incidents yet"
              description="Report an incident to start tracking its progress."
              action={
                <Link to="/incidents/new" className={buttonClass('primary')}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New incident
                </Link>
              }
            />
          )
        ) : (
          <>
            {error && (
              <p role="alert" className="border-b border-line bg-red-50 px-4 py-2 text-sm text-red-800">
                {error}
              </p>
            )}
            <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-muted">
                  <tr className="border-b border-line">
                    <th className="px-4 py-2.5 font-medium">Reference</th>
                    <th className="px-3 py-2.5 font-medium">Title</th>
                    <th className="px-3 py-2.5 font-medium">Service</th>
                    <th className="px-3 py-2.5 font-medium">Severity</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-3 py-2.5 font-medium">Created</th>
                    <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {incidents.map((incident) => (
                    <tr key={incident._id} className="hover:bg-canvas">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted">{incident.incidentRef}</td>
                      <td className="max-w-xs px-3 py-3">
                        <Link to={`/incidents/${incident._id}`} className="block truncate font-medium text-ink hover:text-brand">
                          {incident.title}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-muted">{incident.service?.name ?? '—'}</td>
                      <td className="px-3 py-3">
                        <SeverityBadge severity={incident.severity} />
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={incident.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-muted">{formatDate(incident.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link
                            to={`/incidents/${incident._id}`}
                            aria-label={`View ${incident.incidentRef}`}
                            title="View details"
                            className="rounded p-1.5 text-muted hover:bg-line/50 hover:text-ink"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          <Link
                            to={`/incidents/${incident._id}/edit`}
                            aria-label={`Edit ${incident.incidentRef}`}
                            title="Edit"
                            className="rounded p-1.5 text-muted hover:bg-line/50 hover:text-ink"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setIncidentToDelete(incident)}
                            aria-label={`Delete ${incident.incidentRef}`}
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
            <Pagination pagination={data.pagination} onPageChange={(page) => setFilters((current) => ({ ...current, page }))} />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(incidentToDelete)}
        title="Delete incident"
        message={`Delete ${incidentToDelete?.incidentRef ?? 'this incident'} and its activity history? This cannot be undone.`}
        onConfirm={handleDelete}
        onClose={() => setIncidentToDelete(null)}
      />
    </>
  );
}