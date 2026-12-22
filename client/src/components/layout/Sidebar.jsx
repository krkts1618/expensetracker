import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../../constants/navigation';
import { useUI } from '../../hooks/useUI';
import { useEscapeKey } from '../../hooks/useEscapeKey';
import pennywiseLogo from '../../assets/pennywise-logo.svg';

const ICON_MAP = {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  BarChart3,
  Settings,
};

function SidebarContent({ collapsed, onNavigate, showCloseButton = false, onClose }) {
  const { toggleSidebarCollapsed } = useUI();

  return (
    <div className="flex h-full flex-col bg-sidebar border-r border-line">
      {/* Brand header */}
      <div
        className={[
          'flex h-16 items-center border-b border-line px-4',
          collapsed ? 'justify-center' : 'justify-between',
        ].join(' ')}
      >
        <NavLink
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          <img
            src={pennywiseLogo}
            alt="PennyWise logo"
            className="h-9 w-9 shrink-0 rounded-xl"
          />
          {!collapsed ? (
            <div className="min-w-0">
              <span className="block truncate text-base font-semibold tracking-tight text-ink">
                PennyWise
              </span>
              <span className="block truncate text-[11px] font-medium text-muted">
                Personal Finance
              </span>
            </div>
          ) : null}
        </NavLink>

        {showCloseButton ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-elevated/60 text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : !collapsed ? (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label="Collapse sidebar"
            aria-expanded={!collapsed}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Expand button when collapsed on desktop */}
      {collapsed && !showCloseButton ? (
        <div className="hidden lg:flex justify-center pt-3">
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label="Expand sidebar"
            aria-expanded={!collapsed}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-elevated/40 text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Primary navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        {!collapsed ? (
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
            Workspace
          </p>
        ) : null}

        <ul className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.iconName] || LayoutDashboard;

            return (
              <li key={item.id}>
                <NavLink
                  to={item.path}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    [
                      'group relative flex items-center gap-3 rounded-xl min-h-[44px] px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                      collapsed ? 'justify-center' : '',
                      isActive
                        ? 'bg-brand/15 text-ink border border-brand/30'
                        : 'text-muted hover:text-ink hover:bg-elevated/60 border border-transparent',
                    ]
                      .filter(Boolean)
                      .join(' ')
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={[
                          'w-5 h-5 shrink-0 transition-colors',
                          isActive ? 'text-brand' : 'text-muted group-hover:text-ink',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                      {!collapsed ? <span className="truncate">{item.label}</span> : null}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Authenticated session footer */}
      <div className="border-t border-line p-3">
        {collapsed ? (
          <div
            title="Authenticated JWT Session Active"
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-elevated/50"
          >
            <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
            <span className="sr-only">Authenticated Session Active</span>
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-surface/80 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">JWT Session</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">
                Verified
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Authentication active. Transaction and budget CRUD connect in Phase 4.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Sidebar() {
  const { sidebarCollapsed, mobileNavOpen, closeMobileNav } = useUI();

  useEscapeKey(mobileNavOpen, closeMobileNav);

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={[
          'hidden lg:block shrink-0 transition-all duration-200',
          sidebarCollapsed ? 'w-[76px]' : 'w-64',
        ].join(' ')}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent collapsed={sidebarCollapsed} />
        </div>
      </aside>

      {/* Mobile slide-over navigation drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-canvas/80 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={closeMobileNav}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative z-10 w-72 max-w-[85vw] h-full shadow-elevated"
          >
            <SidebarContent
              collapsed={false}
              showCloseButton
              onClose={closeMobileNav}
              onNavigate={closeMobileNav}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
