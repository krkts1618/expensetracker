import apiClient from './apiClient';
import { API_ENDPOINTS } from './endpoints';

export async function fetchDashboardAnalytics(month, year) {
  const response = await apiClient.get(API_ENDPOINTS.ANALYTICS_DASHBOARD, {
    params: { month, year },
  });
  return response.data.data;
}
