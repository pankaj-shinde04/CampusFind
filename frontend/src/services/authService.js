import { apiRequest } from './apiClient'

export function loginStudent(credentials) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
    fallbackError: 'Login failed.',
    skipAuthReset: true,
  })
}

export function registerStudent(details) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: details,
    fallbackError: 'Registration failed.',
    skipAuthReset: true,
  })
}

export function logoutStudent(token) {
  return apiRequest('/auth/logout', {
    method: 'POST',
    token,
    fallbackError: 'Logout failed.',
    skipAuthReset: true,
  })
}

export function getCurrentStudent(token) {
  return apiRequest('/auth/me', {
    token,
    fallbackError: 'Session check failed.',
  })
}
