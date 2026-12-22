import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronRight, LogOut, Menu, Settings } from 'lucide-react';
import { ROUTE_TITLES } from '../../constants/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useUI } from '../../hooks/useUI';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import { getUserInitials } from '../../utils/formatters';
import SearchInput from '../common/SearchInput';
import Badge from '../common/Badge';

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { openMobileNav, currency } = useUI();
  const [headerSearch, setHeaderSearch] = useState('');
  const [activePopover, setActivePopover] = useState(null); // 'notifications' | 'profile' | 'search' | null
  const [loggingOut, setLoggingOut] = useState(false);
  const controlsRef = useRef(null);

  const pageTitle = ROUTE_TITLES[pathname] || 'Page Not Found';
  const initials = getUserInitials(user?.name);

  useEscapeKey(Boolean(activePopover), () => setActivePopover(null));

  useEffect(() => {
    function handleClickOutside(event) {
      if (controlsRef.current && !controlsRef.current.contains(event.target)) {
        setActivePopover(null);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const togglePopover = (name) => {
    setActivePopover((prev) => (prev === name ? null : name));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    setActivePopover(null);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-line bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer button + breadcrumb/page title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={openMobileNav}
            aria-label="Open navigation menu"
            className="inline-flex lg:hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted">
              <span>PennyWise</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-ink font-medium">{pageTitle}</span>
            </div>
            <h1 className="truncate text-base sm:text-sm font-semibold text-ink sm:hidden">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* Right: Search placeholder, notifications placeholder, user menu placeholder */}
        <div ref={controlsRef} className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Global search interface placeholder */}
          <div className="relative hidden md:block w-64 lg:w-72">
            <SearchInput
              value={headerSearch}
              onChange={(val) => {
                setHeaderSearch(val);
                if (val.trim()) {
                  setActivePopover('search');
                } else if (activePopover === 'search') {
                  setActivePopover(null);
                }
              }}
              placeholder="Search ledger (Phase 4)..."
              ariaLabel="Global search placeholder"
              shortcutHint="UI"
            />
            {activePopover === 'search' && headerSearch.trim() ? (
              <div
                role="status"
                className="absolute right-0 mt-2 w-72 rounded-xl border border-line bg-elevated p-3.5 text-xs shadow-elevated z-40"
              >
                <p className="font-medium text-ink">Global Search Placeholder</p>
                <p className="mt-1 text-muted leading-relaxed">
                  Server-backed search across transactions and budgets will connect in Phase 4.
                </p>
              </div>
            ) : null}
          </div>

          <Badge variant="outline" className="hidden sm:inline-flex">
            {currency}
          </Badge>

          {/* Notification placeholder */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('notifications')}
              aria-label="Notifications placeholder"
              aria-expanded={activePopover === 'notifications'}
              aria-haspopup="true"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
            </button>

            {activePopover === 'notifications' ? (
              <div
                role="region"
                aria-label="Notifications"
                className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-line bg-surface p-4 shadow-elevated z-40"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-line">
                  <span className="text-sm font-semibold text-ink">Notifications</span>
                  <Badge variant="secondary">Placeholder</Badge>
                </div>
                <p className="mt-3 text-xs text-muted leading-relaxed">
                  No active notifications. Real-time budget threshold alerts and account events
                  will connect once backend services are added.
                </p>
              </div>
            ) : null}
          </div>

          {/* Authenticated user profile menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('profile')}
              aria-label="Open account profile menu"
              aria-expanded={activePopover === 'profile'}
              aria-haspopup="menu"
              className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 sm:px-3 text-sm text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/20 text-xs font-semibold text-brand">
                {initials}
              </span>
              <span className="hidden sm:inline max-w-[130px] truncate text-xs font-medium text-ink">
                {user?.name || 'Account'}
              </span>
            </button>

            {activePopover === 'profile' ? (
              <div
                role="menu"
                aria-label="Profile options"
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-elevated z-40"
              >
                <div className="px-3 py-2.5 border-b border-line">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-ink">
                      {user?.name || 'Authenticated User'}
                    </p>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted">{user?.email}</p>
                </div>

                <div className="pt-1.5 space-y-1">
                  <Link
                    to="/settings"
                    role="menuitem"
                    onClick={() => setActivePopover(null)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted hover:text-ink hover:bg-elevated transition-colors"
                  >
                    <Settings className="w-4 h-4" aria-hidden="true" />
                    <span>Account & Display Settings</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={loggingOut}
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-danger hover:bg-danger/10 transition-colors text-left disabled:opacity-50"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
