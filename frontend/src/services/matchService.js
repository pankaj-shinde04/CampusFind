import { apiRequest } from './apiClient'

export function fetchMyMatches(token) {
  return apiRequest('/matches', {
    token,
    fallbackError: 'Could not load matches.',
  })
}

export function respondToMatch(matchId, decision, token) {
  return apiRequest(`/matches/${matchId}/respond`, {
    method: 'POST',
    token,
    body: { decision },
    fallbackError: 'Could not update match response.',
  })
}

export function fetchMyNotifications(token) {
  return apiRequest('/notifications', {
    token,
    fallbackError: 'Could not load notifications.',
  })
}

export function markNotificationRead(notificationId, token) {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: 'PATCH',
    token,
    fallbackError: 'Could not mark notification as read.',
  })
}

export function markAllNotificationsRead(token) {
  return apiRequest('/notifications/read-all', {
    method: 'PATCH',
    token,
    fallbackError: 'Could not mark notifications as read.',
  })
}
