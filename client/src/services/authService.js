import apiClient from './apiClient';
import { API_ENDPOINTS } from './endpoints';

export async function registerUser({ name, email, password, confirmPassword }) {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.REGISTER, {
    name,
    email,
    password,
    confirmPassword,
  });
  return response.data.data;
}

export async function loginUser({ email, password }) {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, {
    email,
    password,
  });
  return response.data.data;
}

export async function logoutUser() {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get(API_ENDPOINTS.AUTH.ME);
  return response.data.data.user;
}

export async function fetchUserProfile() {
  const response = await apiClient.get(API_ENDPOINTS.USERS.PROFILE);
  return response.data.data.user;
}
