import { apiRequest } from './apiClient'

export function fetchChatRoom(matchId, token) {
  return apiRequest(`/chat/${matchId}`, {
    token,
    fallbackError: 'Could not load chat room.',
  })
}

export function sendChatMessage(matchId, text, token) {
  return apiRequest(`/chat/${matchId}/messages`, {
    method: 'POST',
    token,
    body: { text },
    fallbackError: 'Could not send message.',
  })
}
