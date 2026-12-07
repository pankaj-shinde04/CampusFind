const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

async function apiRequest(path, token, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error('Cannot connect to server. Make sure the backend is running.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Request failed.')
  }
  return data
}

export function fetchMyMatches(token) {
  return apiRequest('/matches', token, { method: 'GET' })
}

export function respondToMatch(matchId, decision, token) {
  return apiRequest(`/matches/${matchId}/respond`, token, {
    method: 'POST',
    body: JSON.stringify({ decision }),
  })
}

export function fetchMyNotifications(token) {
  return apiRequest('/notifications', token, { method: 'GET' })
}

export function markNotificationRead(notificationId, token) {
  return apiRequest(`/notifications/${notificationId}/read`, token, {
    method: 'PATCH',
  })
}

export function markAllNotificationsRead(token) {
  return apiRequest('/notifications/read-all', token, {
    method: 'PATCH',
  })
}
