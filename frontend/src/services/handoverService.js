import { apiRequest } from './apiClient'

export function fetchHandoverStatus(matchId, token) {
  return apiRequest(`/handover/${matchId}`, {
    token,
    fallbackError: 'Could not load handover status.',
  })
}

export function generateHandoverQr(matchId, token) {
  return apiRequest(`/handover/${matchId}/qr`, {
    method: 'POST',
    token,
    fallbackError: 'Could not generate QR code.',
  })
}

export function scanHandoverQr(matchId, qrData, token) {
  return apiRequest(`/handover/${matchId}/scan`, {
    method: 'POST',
    token,
    body: { qrData },
    fallbackError: 'Could not verify QR code.',
  })
}

export function confirmHandover(matchId, token) {
  return apiRequest(`/handover/${matchId}/confirm`, {
    method: 'POST',
    token,
    fallbackError: 'Could not confirm handover.',
  })
}
