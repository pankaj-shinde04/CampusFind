import { apiRequest } from './apiClient'

export function createItemReport(mode, formData, token) {
  return apiRequest(`/items/${mode}`, {
    method: 'POST',
    token,
    body: formData,
    isFormData: true,
    fallbackError: 'Could not submit item report.',
  })
}

export function fetchMyItems(token) {
  return apiRequest('/items/my', {
    token,
    fallbackError: 'Could not load your reported items.',
  })
}

export function fetchMyItemById(itemId, token) {
  return apiRequest(`/items/${itemId}`, {
    token,
    fallbackError: 'Could not load item details.',
  })
}

export function updateItemReport(itemId, formData, token) {
  return apiRequest(`/items/${itemId}`, {
    method: 'PUT',
    token,
    body: formData,
    isFormData: true,
    fallbackError: 'Could not update item report.',
  })
}

export function deleteMyItem(itemId, token) {
  return apiRequest(`/items/${itemId}`, {
    method: 'DELETE',
    token,
    fallbackError: 'Could not delete item report.',
  })
}
