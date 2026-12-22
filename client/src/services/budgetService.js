import apiClient from './apiClient';
import { API_ENDPOINTS } from './endpoints';

export async function fetchBudgets() {
  const response = await apiClient.get(API_ENDPOINTS.BUDGETS);
  return response.data.data.budgets;
}

export async function fetchBudgetByPeriod(month, year) {
  const response = await apiClient.get(`${API_ENDPOINTS.BUDGETS}/${month}/${year}`);
  return response.data.data;
}

export async function createBudget(payload) {
  const response = await apiClient.post(API_ENDPOINTS.BUDGETS, payload);
  return response.data.data;
}

export async function updateBudget(id, payload) {
  const response = await apiClient.put(`${API_ENDPOINTS.BUDGETS}/${id}`, payload);
  return response.data.data;
}

export async function deleteBudget(id) {
  const response = await apiClient.delete(`${API_ENDPOINTS.BUDGETS}/${id}`);
  return response.data.data;
}
