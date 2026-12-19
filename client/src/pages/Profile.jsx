import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import { getCurrentUser } from '../api/auth.api';
import useFetch from '../hooks/useFetch';
import { useAuth } from '../context/useAuth';
import { Card, PageHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { ErrorState, Skeleton } from '../components/ui/Feedback';
import { formatDate, getInitials } from '../utils/formatters';

export default function Profile() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { data: user, loading, error, reload } = useFetch(getCurrentUser);

  function handleLogout() {
    logout();
    toast.success('You have been logged out');
    navigate('/login', { replace: true });
  }

  return (
    <>
      <PageHeader title="Profile" description="Your account information." />

      {error && !user ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !user ? (
        <Skeleton className="h-52 max-w-xl" />
      ) : (
        <Card className="max-w-xl">
          <div className="flex items-center gap-4 border-b border-line p-5">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink text-lg font-semibold text-white"
              aria-hidden="true"
            >
              {getInitials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-ink">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>
          <dl className="divide-y divide-line px-5">
            <div className="flex justify-between py-3 text-sm">
              <dt className="text-muted">Name</dt>
              <dd className="font-medium text-ink">{user.name}</dd>
            </div>
            <div className="flex justify-between py-3 text-sm">
              <dt className="text-muted">Email</dt>
              <dd className="font-medium text-ink">{user.email}</dd>
            </div>
            <div className="flex justify-between py-3 text-sm">
              <dt className="text-muted">Member since</dt>
              <dd className="font-medium text-ink">{formatDate(user.createdAt)}</dd>
            </div>
          </dl>
          <div className="border-t border-line p-5">
            <Button variant="secondary" onClick={handleLogout}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}