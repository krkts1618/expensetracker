import apiClient from './apiClient';

/**
 * Canonical API route paths matching the Express backend (/api/*).
 */
export const API_ENDPOINTS = {
  HEALTH: '/health',
  USERS: {
    PROFILE: '/users/profile',
  },
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  TRANSACTIONS: '/transactions',
  BUDGETS: '/budgets',
  ANALYTICS_DASHBOARD: '/analytics/dashboard',
  REPORTS: {
    MONTHLY: '/reports/monthly',
    CATEGORY: '/reports/category',
    EXPORT: '/reports/export',
  },
};

/**
 * Queries the backend health diagnostic endpoint.
 */
export async function checkApiHealth() {
  const response = await apiClient.get(API_ENDPOINTS.HEALTH);
  return response.data;
}
