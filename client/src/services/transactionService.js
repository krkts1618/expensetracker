import apiClient from './apiClient';
import { API_ENDPOINTS } from './endpoints';

function buildCleanQueryParams(params = {}) {
  const cleaned = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export async function fetchTransactions(params = {}) {
  const response = await apiClient.get(API_ENDPOINTS.TRANSACTIONS, {
    params: buildCleanQueryParams(params),
  });
  return response.data.data;
}

export async function fetchTransactionById(id) {
  const response = await apiClient.get(`${API_ENDPOINTS.TRANSACTIONS}/${id}`);
  return response.data.data.transaction;
}

export async function createTransaction(payload) {
  const response = await apiClient.post(API_ENDPOINTS.TRANSACTIONS, payload);
  return response.data.data.transaction;
}

export async function updateTransaction(id, payload) {
  const response = await apiClient.put(`${API_ENDPOINTS.TRANSACTIONS}/${id}`, payload);
  return response.data.data.transaction;
}

export async function deleteTransaction(id) {
  const response = await apiClient.delete(`${API_ENDPOINTS.TRANSACTIONS}/${id}`);
  return response.data.data;
}
