const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function getAuthHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function handleJsonResponse(response, fallbackMessage) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || fallbackMessage)
  }
  return data
}

export async function createItemReport(mode, formData, token) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/items/${mode}`, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(token),
      body: formData,
    })
  } catch {
    throw new Error('Cannot connect to server. Make sure the backend is running.')
  }

  return handleJsonResponse(response, 'Could not submit item report.')
}

export async function fetchMyItems(token) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/items/my`, {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders(token),
    })
  } catch {
    throw new Error('Cannot connect to server. Make sure the backend is running.')
  }

  return handleJsonResponse(response, 'Could not load your reported items.')
}

export async function deleteMyItem(itemId, token) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/items/${itemId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders(token),
    })
  } catch {
    throw new Error('Cannot connect to server. Make sure the backend is running.')
  }

  return handleJsonResponse(response, 'Could not delete item report.')
}
