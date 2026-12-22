export const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    description: 'Financial overview and illustrative analytics',
    iconName: 'LayoutDashboard',
  },
  {
    id: 'transactions',
    label: 'Transactions',
    path: '/transactions',
    description: 'Browse, filter, and validate ledger entries',
    iconName: 'ArrowLeftRight',
  },
  {
    id: 'budgets',
    label: 'Budgets',
    path: '/budgets',
    description: 'Monthly spending limits and threshold alerts',
    iconName: 'Wallet',
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/reports',
    description: 'Monthly breakdowns and statement exports',
    iconName: 'BarChart3',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    description: 'Display preferences and account configuration',
    iconName: 'Settings',
  },
];

export const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/reports': 'Reports',
  '/settings': 'Settings',
};
