function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
    .trim()
    .replace(/\/+$/, '')
  return raw.endsWith('/api') ? raw : `${raw}/api`
}

export function resolveSocketUrl() {
  const raw = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000')
    .trim()
    .replace(/\/+$/, '')
  return raw.endsWith('/api') ? raw.slice(0, -4) : raw
}

const API_BASE_URL = resolveApiBaseUrl()

export async function apiRequest(
  path,
  {
    method = 'GET',
    token = '',
    body,
    isFormData = false,
    fallbackError = 'Request failed.',
    skipAuthReset = false,
  } = {},
) {
  const headers = {}
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot connect to server. Make sure the backend is running.')
  }

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {}

  if (!response.ok) {
    if (response.status === 401 && !skipAuthReset) {
      window.dispatchEvent(new CustomEvent('campusfind:unauthorized'))
    }
    throw new Error(data.message || fallbackError)
  }

  return data
}
