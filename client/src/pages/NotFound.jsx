import { Link } from 'react-router-dom';
import Brand from '../components/ui/Brand';
import { buttonClass } from '../components/ui/buttonClass';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Brand />
      <p className="mt-10 text-sm font-medium text-brand">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">The page you are looking for doesn't exist or has been moved.</p>
      <Link to="/dashboard" className={`${buttonClass('primary')} mt-6`}>
        Go to dashboard
      </Link>
    </div>
  );
}