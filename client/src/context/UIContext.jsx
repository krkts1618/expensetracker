import { useMemo, useState } from 'react';
import { UIContext } from './uiContext.js';
import { formatMonthYearLabel } from '../utils/formatters';

function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Provides transient UI preferences and layout state across the application.
 * Defaults currency display to INR (₹).
 */
export function UIProvider({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey);
  const [currency, setCurrency] = useState('INR');
  const [compactMode, setCompactMode] = useState(false);

  const selectedMonthLabel = useMemo(() => {
    const [yearStr, monthStr] = String(selectedMonth || '').split('-');
    return formatMonthYearLabel(monthStr, yearStr);
  }, [selectedMonth]);

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed: () => setSidebarCollapsed((prev) => !prev),
      mobileNavOpen,
      setMobileNavOpen,
      openMobileNav: () => setMobileNavOpen(true),
      closeMobileNav: () => setMobileNavOpen(false),
      selectedMonth,
      selectedMonthLabel,
      setSelectedMonth,
      currency,
      setCurrency,
      compactMode,
      setCompactMode,
    }),
    [sidebarCollapsed, mobileNavOpen, selectedMonth, selectedMonthLabel, currency, compactMode]
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}
