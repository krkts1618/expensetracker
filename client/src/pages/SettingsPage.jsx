import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, Lock, LogOut, Palette, Shield, User } from 'lucide-react';
import { CURRENCY_OPTIONS } from '../constants/finance';
import { useAuth } from '../hooks/useAuth';
import { useUI } from '../hooks/useUI';
import { getUserInitials } from '../utils/formatters';
import PageHeader from '../components/layout/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import FilterDropdown from '../components/common/FilterDropdown';
import PlaceholderNotice from '../components/common/PlaceholderNotice';

const THEME_SWATCHES = [
  { name: 'Canvas', hex: '#0B0F19' },
  { name: 'Sidebar', hex: '#101625' },
  { name: 'Card', hex: '#151D2E' },
  { name: 'Primary', hex: '#8B5CF6' },
  { name: 'Secondary', hex: '#22D3EE' },
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    currency,
    setCurrency,
    compactMode,
    setCompactMode,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useUI();

  const [loggingOut, setLoggingOut] = useState(false);
  const nameId = useId();
  const emailId = useId();
  const initials = getUserInitials(user?.name);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    navigate('/login', { replace: true });
  };

  const currencySelectOptions = CURRENCY_OPTIONS.map((item) => ({
    value: item.code,
    label: item.label,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Adjust local UI display preferences and preview upcoming account controls."
        badge={<Badge variant="primary">Local UI Controls</Badge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6">
        {/* Authenticated Profile Summary */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">Profile Settings</h3>
                <p className="text-xs text-muted">Authenticated account details</p>
              </div>
            </div>
            <Badge variant="success">Verified Session</Badge>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-line bg-elevated/40 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-brand/20 text-sm font-semibold text-ink">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">
                {user?.name || 'Authenticated User'}
              </p>
              <p className="truncate text-xs text-muted">{user?.email}</p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor={nameId} className="block text-xs font-medium text-muted mb-1.5">
                Full Name
              </label>
              <input
                id={nameId}
                type="text"
                disabled
                value={user?.name || ''}
                readOnly
                className="w-full min-h-[42px] rounded-xl border border-line bg-elevated/40 px-3.5 py-2 text-sm text-ink/80 cursor-not-allowed"
              />
            </div>

            <div>
              <label htmlFor={emailId} className="block text-xs font-medium text-muted mb-1.5">
                Email Address
              </label>
              <input
                id={emailId}
                type="email"
                disabled
                value={user?.email || ''}
                readOnly
                className="w-full min-h-[42px] rounded-xl border border-line bg-elevated/40 px-3.5 py-2 text-sm text-ink/80 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-muted">
              Profile editing endpoints arrive in a later update.
            </span>
            <Button variant="secondary" disabled>
              Edit Profile (Future)
            </Button>
          </div>
        </section>

        {/* Currency Display Preference */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan/30 bg-cyan/15 text-cyan">
                <Globe className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">Currency Display</h3>
                <p className="text-xs text-muted">Active across header, charts, and forms</p>
              </div>
            </div>
            <Badge variant="success">Interactive</Badge>
          </div>

          <FilterDropdown
            label="Preferred Display Currency"
            value={currency}
            onChange={setCurrency}
            options={currencySelectOptions}
          />

          <PlaceholderNotice
            variant="info"
            message={`Currently displaying currency indicators in ${currency} for this session. Saving currency preferences to your user profile connects in Phase 3.`}
          />
        </section>

        {/* Appearance Preferences */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand">
                <Palette className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">Appearance Preferences</h3>
                <p className="text-xs text-muted">Midnight Finance design system</p>
              </div>
            </div>
            <Badge variant="success">Interactive</Badge>
          </div>

          <div className="rounded-xl border border-line bg-elevated/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-ink">Active Theme</span>
              <Badge variant="primary">Midnight Finance</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {THEME_SWATCHES.map((swatch) => (
                <div
                  key={swatch.name}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/15"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden="true"
                  />
                  <span className="text-muted">{swatch.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-elevated/30 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">Compact Spacing Density</p>
                <p className="text-xs text-muted">Reduces vertical spacing in main workspace</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compactMode}
                aria-label="Toggle compact spacing density"
                onClick={() => setCompactMode((prev) => !prev)}
                className={[
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                  compactMode ? 'bg-brand border-brand' : 'bg-elevated border-line',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-block h-4 w-4 rounded-full bg-ink transition-transform',
                    compactMode ? 'translate-x-6' : 'translate-x-1',
                  ].join(' ')}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-elevated/30 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-ink">Collapsed Desktop Sidebar</p>
                <p className="text-xs text-muted">Maximize horizontal canvas on desktop</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sidebarCollapsed}
                aria-label="Toggle collapsed desktop sidebar"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                className={[
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60',
                  sidebarCollapsed ? 'bg-brand border-brand' : 'bg-elevated border-line',
                ].join(' ')}
              >
                <span
                  className={[
                    'inline-block h-4 w-4 rounded-full bg-ink transition-transform',
                    sidebarCollapsed ? 'translate-x-6' : 'translate-x-1',
                  ].join(' ')}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Account & Session Security */}
        <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-elevated text-cyan">
                <Shield className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">Account & Security</h3>
                <p className="text-xs text-muted">Stateless JWT session controls</p>
              </div>
            </div>
            <Badge variant="success">Active</Badge>
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-line bg-elevated/30 px-4 py-3">
              <p className="text-sm font-medium text-ink">Stateless Bearer JWT Session</p>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                Access tokens are held in browser sessionStorage for the current tab session.
                Signing out clears local credentials immediately, though any previously copied
                token remains valid until its configured expiration.
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-elevated/30 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">Account Data Export & Deletion</p>
                <p className="text-xs text-muted">
                  Server-side archive export and account removal connect in Phase 6.
                </p>
              </div>
              <Lock className="w-4 h-4 shrink-0 text-muted" aria-hidden="true" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-line">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={LogOut}
              disabled={loggingOut}
              onClick={handleLogout}
            >
              {loggingOut ? 'Signing out...' : 'Sign Out'}
            </Button>
            <Button variant="danger" size="sm" disabled>
              Delete Account (Unavailable)
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
