import { useCallback, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { resolveSocketUrl } from '../services/apiClient'
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/matchService'
import { useAuth } from './useAuth'
import { NotificationContext } from './useNotifications'

const SOCKET_URL = resolveSocketUrl()

export function NotificationProvider({ children }) {
  const { user, token } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [matchSyncTick, setMatchSyncTick] = useState(0)

  const refreshNotifications = useCallback(async () => {
    if (!token || !user) return
    try {
      const data = await fetchMyNotifications(token)
      setNotifications(data.notifications || [])
    } catch {
      // Ignore transient errors during background refresh
    }
  }, [token, user])

  useEffect(() => {
    if (!token || !user) return undefined

    let active = true
    fetchMyNotifications(token)
      .then((data) => {
        if (active) setNotifications(data.notifications || [])
      })
      .catch(() => {})

    const socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
    })

    socket.on('notification:new', ({ notification }) => {
      if (notification) {
        setNotifications((prev) => {
          if (prev.some((n) => n._id === notification._id)) return prev
          return [notification, ...prev]
        })
      }
    })

    socket.on('match:new', () => {
      setMatchSyncTick((prev) => prev + 1)
    })

    socket.on('match:updated', () => {
      setMatchSyncTick((prev) => prev + 1)
    })

    socket.on('handover:updated', () => {
      setMatchSyncTick((prev) => prev + 1)
    })

    return () => {
      active = false
      socket.disconnect()
    }
  }, [token, user])

  async function markRead(notificationId) {
    if (!token) return
    await markNotificationRead(notificationId, token)
    setNotifications((prev) =>
      prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n)),
    )
  }

  async function markAllRead() {
    if (!token) return
    await markAllNotificationsRead(token)
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
  }

  const visibleNotifications = user ? notifications : []
  const unreadCount = visibleNotifications.filter((n) => !n.isRead).length

  return (
    <NotificationContext.Provider
      value={{
        notifications: visibleNotifications,
        unreadCount,
        matchSyncTick,
        markRead,
        markAllRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}
