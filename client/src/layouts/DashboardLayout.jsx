import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Flame, LayoutDashboard, LogOut, Menu, Server, User, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Brand from '../components/ui/Brand';
import { useAuth } from '../context/useAuth';
import { getInitials } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/incidents', label: 'Incidents', icon: Flame },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/profile', label: 'Profile', icon: User },
];

function getBreadcrumb(pathname) {
  if (pathname === '/incidents/new') return ['Incidents', 'New incident'];
  if (pathname.startsWith('/incidents/') && pathname.endsWith('/edit')) return ['Incidents', 'Edit incident'];
  if (pathname.startsWith('/incidents/')) return ['Incidents', 'Details'];
  if (pathname === '/incidents') return ['Incidents'];
  if (pathname === '/services') return ['Services'];
  if (pathname === '/profile') return ['Profile'];
  return ['Overview'];
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const menuOpen = menuOpenPath === location.pathname;
  const breadcrumb = getBreadcrumb(location.pathname);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => event.key === 'Escape' && setMenuOpenPath(null);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  function handleLogout() {
    logout();
    toast.success('You have been logged out');
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      {menuOpen && <div className="fixed inset-0 z-30 bg-ink/50 lg:hidden" aria-hidden="true" onClick={() => setMenuOpenPath(null)} />}

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-ink px-3 py-4 transition-[transform,visibility] duration-200 lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full max-lg:invisible'
        }`}
      >
        <div className="flex items-center justify-between px-2 pb-6">
          <Brand light />
          <button
            type="button"
            onClick={() => setMenuOpenPath(null)}
            aria-label="Close navigation"
            className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center gap-3 px-2">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-olive/30 text-sm font-semibold text-white"
              aria-hidden="true"
            >
              {getInitials(user?.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{user?.name}</p>
              <p className="truncate text-xs text-white/60">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas px-4 lg:px-8">
          <button
            type="button"
            onClick={() => setMenuOpenPath(location.pathname)}
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            className="rounded p-1.5 text-ink hover:bg-line/60 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
            {breadcrumb.map((crumb, index) => (
              <span key={crumb} className="flex items-center gap-1.5">
                {index > 0 && <ChevronRight className="h-3.5 w-3.5 text-olive" aria-hidden="true" />}
                <span className={index === breadcrumb.length - 1 ? 'font-medium text-ink' : 'text-muted'}>{crumb}</span>
              </span>
            ))}
          </nav>

          <Link
            to="/profile"
            aria-label="Open your profile"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white"
          >
            {getInitials(user?.name)}
          </Link>
        </header>

        <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}