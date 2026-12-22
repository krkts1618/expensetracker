export const CURRENCY_OPTIONS = [
  { code: 'USD', symbol: '$', label: 'USD ($) — US Dollar' },
  { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro' },
  { code: 'GBP', symbol: '£', label: 'GBP (£) — British Pound' },
  { code: 'INR', symbol: '₹', label: 'INR (₹) — Indian Rupee' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$) — Canadian Dollar' },
];

export const MONTH_OPTIONS = [
  { value: '2026-12', label: 'December 2026' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-10', label: 'October 2026' },
  { value: '2026-09', label: 'September 2026' },
  { value: '2026-08', label: 'August 2026' },
  { value: '2026-07', label: 'July 2026' },
];

export const TRANSACTION_TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export const EXPENSE_CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Bills',
  'Healthcare',
  'Education',
  'Travel',
  'Housing',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Gift',
  'Other',
];

export const ALL_CATEGORIES = Array.from(
  new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])
);

export const DATE_FILTER_PLACEHOLDERS = [
  { value: 'all', label: 'All Dates (UI Placeholder)' },
  { value: 'this_month', label: 'Current Month' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'last_90_days', label: 'Last 90 Days' },
];

/**
 * Illustrative sample datasets for Phase 1 chart visualization only.
 * These are explicitly labeled in the UI as sample/placeholder data and are
 * never presented as real user financial records.
 */
export const SAMPLE_MONTHLY_CASHFLOW = [
  { month: 'Jul', income: 4200, expense: 2950 },
  { month: 'Aug', income: 4350, expense: 3180 },
  { month: 'Sep', income: 4100, expense: 2840 },
  { month: 'Oct', income: 4600, expense: 3290 },
  { month: 'Nov', income: 4550, expense: 3050 },
  { month: 'Dec', income: 4800, expense: 3120 },
];

export const SAMPLE_CATEGORY_SPENDING = [
  { name: 'Housing & Rent', value: 1350, color: '#8B5CF6' },
  { name: 'Food & Dining', value: 520, color: '#22D3EE' },
  { name: 'Groceries', value: 410, color: '#22C55E' },
  { name: 'Transportation', value: 290, color: '#F59E0B' },
  { name: 'Utilities', value: 240, color: '#6366F1' },
  { name: 'Entertainment', value: 190, color: '#EC4899' },
];

export const SAMPLE_EXPENSE_TREND = [
  { week: 'Week 1', spend: 680, baseline: 750 },
  { week: 'Week 2', spend: 820, baseline: 750 },
  { week: 'Week 3', spend: 710, baseline: 750 },
  { week: 'Week 4', spend: 910, baseline: 750 },
];

export const BUDGET_ALERT_THRESHOLDS = [
  { value: '75', label: '75% of budget' },
  { value: '80', label: '80% of budget' },
  { value: '90', label: '90% of budget' },
];
