const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

async function authRequest(endpoint, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
      credentials: 'include',
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch {
    throw new Error('Cannot connect to server. Start the backend server to sign in.')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Authentication request failed.')
  }
  return data
}

export function loginStudent(credentials) {
  return authRequest('login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function registerStudent(details) {
  return authRequest('register', {
    method: 'POST',
    body: JSON.stringify(details),
  })
}

export function logoutStudent(token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  return authRequest('logout', { method: 'POST', headers })
}

export function getCurrentStudent(token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  return authRequest('me', { method: 'GET', headers })
}
