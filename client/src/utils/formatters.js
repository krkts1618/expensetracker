import { CURRENCY_OPTIONS } from '../constants/finance';

/**
 * Returns currency symbol for a given ISO currency code.
 */
export function getCurrencySymbol(currencyCode = 'INR') {
  const match = CURRENCY_OPTIONS.find((item) => item.code === currencyCode);
  return match ? match.symbol : '₹';
}

/**
 * Formats a numeric amount consistently, defaulting to INR (₹).
 * Returns '--' when the value is null or undefined.
 */
export function formatCurrencyPlaceholder(amount, currencyCode = 'INR') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '--';
  }

  const locale = currencyCode === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export const formatCurrency = formatCurrencyPlaceholder;

export function formatCompactCurrency(amount, currencyCode = 'INR') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '--';
  }

  const locale = currencyCode === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(amount));
}

/**
 * Formats an ISO date string in UTC so date-only entries never shift across timezones.
 */
export function formatDisplayDate(isoValue) {
  if (!isoValue) return '--';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return '--';

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  }).format(parsed);
}

/**
 * Converts an ISO date string into YYYY-MM-DD for HTML date inputs.
 */
export function toInputDateValue(isoValue) {
  if (!isoValue) return getTodayISODate();
  const str = String(isoValue);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return getTodayISODate();
  return parsed.toISOString().slice(0, 10);
}

/**
 * Formats numeric month (1..12) and year into a readable period label.
 */
export function formatMonthYearLabel(month, year) {
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11 || !year) return `${month}/${year}`;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(Number(year), monthIndex, 1)));
}

/**
 * Returns a time-aware greeting based on the client clock.
 */
export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Returns today's date formatted as YYYY-MM-DD for HTML date inputs.
 */
export function getTodayISODate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes up to two uppercase profile initials from a user's full name.
 */
export function getUserInitials(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'PW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Extracts a safe first name for dashboard greetings.
 */
export function getFirstName(name = '') {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return parts[0] || '';
}
