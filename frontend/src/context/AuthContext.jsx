import { useEffect, useState } from 'react'
import { getCurrentStudent, logoutStudent } from '../services/authService'
import { AuthContext } from './useAuth'

const TOKEN_KEY = 'campusfind_token'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    function handleUnauthorized() {
      localStorage.removeItem(TOKEN_KEY)
      setToken('')
      setUser(null)
    }

    window.addEventListener('campusfind:unauthorized', handleUnauthorized)
    return () => {
      window.removeEventListener('campusfind:unauthorized', handleUnauthorized)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function hydrateUser() {
      if (!token) {
        if (active) setLoading(false)
        return
      }

      try {
        const data = await getCurrentStudent(token)
        if (active) setUser(data.user)
      } catch {
        localStorage.removeItem(TOKEN_KEY)
        if (active) {
          setToken('')
          setUser(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    hydrateUser()
    return () => {
      active = false
    }
  }, [token])

  function setAuthSession(data) {
    if (data?.token) {
      localStorage.setItem(TOKEN_KEY, data.token)
      setToken(data.token)
    }
    if (data?.user) {
      setUser(data.user)
    }
  }

  async function logout() {
    try {
      await logoutStudent(token)
    } catch {
      // Clear local session even if server is unreachable
    } finally {
      localStorage.removeItem(TOKEN_KEY)
      setToken('')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, setAuthSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
