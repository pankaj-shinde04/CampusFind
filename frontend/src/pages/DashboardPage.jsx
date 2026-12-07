import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import { useAuth } from '../context/useAuth'
import { deleteMyItem, fetchMyItems } from '../services/itemService'
import {
  fetchMyMatches,
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  respondToMatch,
} from '../services/matchService'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

function ItemCard({ item, onDelete }) {
  const formattedDate = new Date(item.itemDate).toLocaleDateString()

  return (
    <article className="flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-5">
      <div>
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt={item.itemName}
            className="mb-4 h-44 w-full rounded-md border border-gray-200 object-cover"
          />
        )}

        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-gray-900">{item.itemName}</h3>
          <span
            className={`shrink-0 rounded px-2.5 py-0.5 text-xs font-semibold ${
              item.reportType === 'found'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {item.status}
          </span>
        </div>

        <p className="mt-1 text-sm font-medium text-blue-900">{item.category}</p>
        <p className="mt-2 text-base text-gray-600">{item.description}</p>

        <dl className="mt-3 space-y-1 text-sm text-gray-600">
          <div>
            <dt className="inline font-medium text-gray-800">Location: </dt>
            <dd className="inline">{item.location}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-gray-800">Date: </dt>
            <dd className="inline">
              {formattedDate}
              {item.approximateTime ? ` (${item.approximateTime})` : ''}
            </dd>
          </div>
          {item.color && (
            <div>
              <dt className="inline font-medium text-gray-800">Color: </dt>
              <dd className="inline">{item.color}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="mt-4 border-t border-gray-100 pt-3">
        <button
          type="button"
          onClick={() => onDelete(item._id)}
          className="text-sm font-medium text-red-700 hover:underline"
        >
          Delete Report
        </button>
      </div>
    </article>
  )
}

function MatchCard({ match, onRespond, busyMatchId }) {
  const isBusy = busyMatchId === match.id
  const { lostItem, foundItem } = match

  return (
    <article className="rounded-lg border border-gray-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded bg-blue-900 px-3 py-1 text-sm font-semibold text-white">
            {match.similarityScore}% Match
          </span>
          <span className="rounded bg-gray-100 px-2.5 py-1 text-xs font-semibold uppercase text-gray-700">
            {match.matchType === 'image-to-image' ? 'Image-to-Image' : 'Image-to-Text'}
          </span>
          <span className="text-sm text-gray-600">
            With <strong className="text-gray-900">{match.otherUserName}</strong>
          </span>
        </div>

        <span
          className={`rounded px-2.5 py-1 text-xs font-semibold ${
            match.status === 'accepted'
              ? 'bg-emerald-100 text-emerald-800'
              : match.status === 'rejected'
                ? 'bg-red-100 text-red-800'
                : 'bg-amber-100 text-amber-800'
          }`}
        >
          {match.status === 'accepted'
            ? 'Both Accepted'
            : match.status === 'rejected'
              ? 'Rejected'
              : 'Pending Acceptance'}
        </span>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Lost Report {match.role === 'lost' ? '(Yours)' : ''}
          </p>
          {lostItem.imageUrl && (
            <img
              src={lostItem.imageUrl}
              alt={lostItem.itemName}
              className="mt-2 h-32 w-full rounded object-cover"
            />
          )}
          <h3 className="mt-2 text-base font-semibold text-gray-900">{lostItem.itemName}</h3>
          <p className="mt-1 text-sm text-gray-600">{lostItem.description}</p>
          <p className="mt-1.5 text-sm text-gray-700">
            <strong>Location:</strong> {lostItem.location}
          </p>
        </div>

        <div className="rounded-md border border-gray-200 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Found Report {match.role === 'found' ? '(Yours)' : ''}
          </p>
          {foundItem.imageUrl && (
            <img
              src={foundItem.imageUrl}
              alt={foundItem.itemName}
              className="mt-2 h-32 w-full rounded object-cover"
            />
          )}
          <h3 className="mt-2 text-base font-semibold text-gray-900">{foundItem.itemName}</h3>
          <p className="mt-1 text-sm text-gray-600">{foundItem.description}</p>
          <p className="mt-1.5 text-sm text-gray-700">
            <strong>Location:</strong> {foundItem.location}
          </p>
        </div>
      </div>

      {match.matchReasons?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {match.matchReasons.map((reason) => (
            <span
              key={reason}
              className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700"
            >
              {reason}
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        {match.status === 'accepted' ? (
          <p className="text-sm font-medium text-emerald-800">
            Both students accepted! Temporary 2-hour chat &amp; QR handover module comes next.
          </p>
        ) : match.status === 'rejected' ? (
          <p className="text-sm text-gray-600">This match was declined.</p>
        ) : match.myDecision === 'accepted' ? (
          <p className="text-sm font-medium text-blue-900">
            You accepted. Waiting for {match.otherUserName} to accept before chat opens.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRespond(match.id, 'accepted')}
              className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              Accept Match
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRespond(match.id, 'rejected')}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              Reject
            </button>
          </div>
        )}
      </div>
    </article>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user, token, logout } = useAuth()
  const [lostItems, setLostItems] = useState([])
  const [foundItems, setFoundItems] = useState([])
  const [matches, setMatches] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyMatchId, setBusyMatchId] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  const fetchAllDashboardData = useCallback(async () => {
    const [itemsData, matchesData, notifData] = await Promise.all([
      fetchMyItems(token),
      fetchMyMatches(token),
      fetchMyNotifications(token),
    ])
    return { itemsData, matchesData, notifData }
  }, [token])

  const loadDashboardData = useCallback(async () => {
    try {
      const { itemsData, matchesData, notifData } = await fetchAllDashboardData()
      setLostItems(itemsData.lostItems || [])
      setFoundItems(itemsData.foundItems || [])
      setMatches(matchesData.matches || [])
      setNotifications(notifData.notifications || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [fetchAllDashboardData])

  useEffect(() => {
    let active = true

    async function init() {
      try {
        const { itemsData, matchesData, notifData } = await fetchAllDashboardData()
        if (!active) return
        setLostItems(itemsData.lostItems || [])
        setFoundItems(itemsData.foundItems || [])
        setMatches(matchesData.matches || [])
        setNotifications(notifData.notifications || [])
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    init()
    return () => {
      active = false
    }
  }, [fetchAllDashboardData])

  useEffect(() => {
    if (!token) return undefined

    const socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
    })

    socket.on('notification:new', ({ notification }) => {
      if (notification) {
        setNotifications((prev) => [notification, ...prev])
      }
    })

    socket.on('match:new', () => {
      loadDashboardData()
    })

    socket.on('match:updated', () => {
      loadDashboardData()
    })

    return () => {
      socket.disconnect()
    }
  }, [token, loadDashboardData])

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  async function handleDeleteItem(itemId) {
    setError('')
    try {
      await deleteMyItem(itemId, token)
      await loadDashboardData()
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleRespondMatch(matchId, decision) {
    setError('')
    setBusyMatchId(matchId)
    try {
      const data = await respondToMatch(matchId, decision, token)
      setMatches((prev) => prev.map((m) => (m.id === matchId ? data.match : m)))
      await loadDashboardData()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyMatchId('')
    }
  }

  async function handleMarkRead(notificationId) {
    try {
      await markNotificationRead(notificationId, token)
      setNotifications((prev) =>
        prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n)),
      )
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead(token)
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    } catch (err) {
      setError(err.message)
    }
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between px-6 py-4 sm:px-10 lg:px-14">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-gray-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-900 text-sm font-bold text-white">
              CF
            </span>
            <span>CampusFind</span>
          </Link>

          <div className="hidden items-center gap-4 md:flex">
            <div className="text-right">
              <p className="text-base font-semibold text-gray-900">{user?.name}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-800 transition-colors hover:bg-gray-50"
            >
              Log Out
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle dashboard menu"
            className="inline-flex items-center justify-center rounded-md p-2 text-gray-700 hover:bg-gray-100 md:hidden"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.75"
              stroke="currentColor"
              aria-hidden="true"
            >
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-gray-200 bg-white px-6 py-4 md:hidden">
            <p className="text-base font-semibold text-gray-900">{user?.name}</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 w-full rounded-md border border-gray-300 px-4 py-2.5 text-base font-medium text-gray-800 hover:bg-gray-50"
            >
              Log Out
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-6 py-10 sm:px-10 lg:px-14">
        <div className="flex flex-col justify-between gap-5 border-b border-gray-200 pb-8 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1.5 text-base text-gray-600">
              Report a lost or found item on campus.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/report-lost"
              className="inline-flex items-center justify-center rounded-md bg-blue-900 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-800"
            >
              Report Lost
            </Link>
            <Link
              to="/report-found"
              className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-6 py-3 text-base font-semibold text-gray-800 transition-colors hover:bg-gray-50"
            >
              Report Found
            </Link>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-8 text-base text-gray-600">Loading your dashboard...</p>
        ) : (
          <div className="mt-8 space-y-10">
            {notifications.length > 0 && (
              <section className="rounded-lg border border-gray-200 bg-white p-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-gray-900">
                    Notifications {unreadCount > 0 ? `(${unreadCount} new)` : ''}
                  </h2>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-sm font-medium text-blue-900 hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <ul className="mt-4 divide-y divide-gray-100">
                  {notifications.map((notif) => (
                    <li
                      key={notif._id}
                      className={`flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center ${
                        notif.isRead ? 'opacity-70' : ''
                      }`}
                    >
                      <div>
                        <p className="text-base font-semibold text-gray-900">{notif.title}</p>
                        <p className="text-sm text-gray-600">{notif.message}</p>
                      </div>
                      {!notif.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(notif._id)}
                          className="shrink-0 self-start text-sm font-medium text-blue-900 hover:underline sm:self-center"
                        >
                          Mark read
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {matches.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-gray-900">Possible Matches</h2>
                <div className="mt-4 space-y-5">
                  {matches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      onRespond={handleRespondMatch}
                      busyMatchId={busyMatchId}
                    />
                  ))}
                </div>
              </section>
            )}

            {lostItems.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-gray-900">My Lost Items</h2>
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {lostItems.map((item) => (
                    <ItemCard key={item._id} item={item} onDelete={handleDeleteItem} />
                  ))}
                </div>
              </section>
            )}

            {foundItems.length > 0 && (
              <section>
                <h2 className="text-2xl font-bold text-gray-900">My Found Items</h2>
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {foundItems.map((item) => (
                    <ItemCard key={item._id} item={item} onDelete={handleDeleteItem} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
