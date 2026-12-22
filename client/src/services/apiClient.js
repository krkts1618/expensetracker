import axios from 'axios';
import { clearAccessToken, getAccessToken } from '../utils/authStorage';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

let unauthorizedHandler = null;

/**
 * Registers an AuthContext callback invoked when an authenticated request
 * receives HTTP 401, clearing session state without hard reload loops.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status || null;
    const requestUrl = error.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      clearAccessToken();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    const isNetworkError = !error.response;
    const normalizedError = {
      success: false,
      status,
      isNetworkError,
      message: isNetworkError
        ? 'Network error: unable to connect to the PennyWise server. Verify the backend is running.'
        : error.response?.data?.message || 'Request failed. Please try again.',
      errors: error.response?.data?.errors || [],
    };

    return Promise.reject(normalizedError);
  }
);

export default apiClient;
