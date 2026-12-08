import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/useAuth'
import { useNotifications } from '../context/useNotifications'
import { deleteMyItem, fetchMyItems } from '../services/itemService'
import { fetchMyMatches, respondToMatch } from '../services/matchService'

const MATCHES_PER_PAGE = 2

function ItemDetailsList({ item }) {
  const formattedDate = new Date(item.itemDate).toLocaleDateString()

  return (
    <dl className="mt-3 space-y-1 text-sm text-gray-600">
      <div>
        <dt className="inline font-medium text-gray-800">Category: </dt>
        <dd className="inline">{item.category}</dd>
      </div>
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
      {item.brand && (
        <div>
          <dt className="inline font-medium text-gray-800">Brand: </dt>
          <dd className="inline">{item.brand}</dd>
        </div>
      )}
      {item.visibleCharacteristics && (
        <div>
          <dt className="inline font-medium text-gray-800">Marks: </dt>
          <dd className="inline">{item.visibleCharacteristics}</dd>
        </div>
      )}
    </dl>
  )
}

function ItemCard({ item, onDelete }) {
  return (
    <article className="flex flex-col justify-between rounded-lg border border-gray-200 bg-white p-5">
      <div>
        {item.imageUrl && (
          <img
            src={item.imageUrl}
            alt={item.itemName}
            className="mb-4 h-48 w-full rounded-md border border-gray-200 bg-gray-50 object-contain p-1"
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

        <p className="mt-2 text-base text-gray-600">{item.description}</p>
        <ItemDetailsList item={item} />
      </div>

      <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-3">
        <Link
          to={`/items/${item._id}/edit`}
          className="text-sm font-semibold text-blue-900 hover:underline"
        >
          Edit
        </Link>
        <button
          type="button"
          onClick={() => onDelete(item._id)}
          className="text-sm font-medium text-red-700 hover:underline"
        >
          Delete
        </button>
      </div>
    </article>
  )
}

function MatchSubCard({ item, label, isYours, badgeClass }) {
  return (
    <div className="flex flex-col rounded-lg border border-gray-200 bg-gray-50 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded px-2.5 py-0.5 text-xs font-semibold uppercase ${badgeClass}`}>
          {label} {isYours ? '(Yours)' : ''}
        </span>
        <span className="text-xs font-medium text-gray-500">{item.status}</span>
      </div>

      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.itemName}
          className="mt-3 h-48 w-full rounded-md border border-gray-200 bg-white object-contain p-1"
        />
      ) : (
        <div className="mt-3 flex h-48 w-full items-center justify-center rounded-md border border-dashed border-gray-300 bg-white text-sm text-gray-400">
          No photo uploaded
        </div>
      )}

      <h3 className="mt-3 text-lg font-semibold text-gray-900">{item.itemName}</h3>
      <p className="mt-1 text-base text-gray-600">{item.description}</p>
      <ItemDetailsList item={item} />
    </div>
  )
}

function MatchCard({ match, onRespond, busyMatchId }) {
  const isBusy = busyMatchId === match.id
  const { lostItem, foundItem } = match
  const isLostRole = match.role === 'lost'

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
              : 'Pending'}
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <MatchSubCard
          item={lostItem}
          label="Lost Item"
          isYours={isLostRole}
          badgeClass="bg-amber-100 text-amber-800"
        />
        <MatchSubCard
          item={foundItem}
          label="Found Item"
          isYours={!isLostRole}
          badgeClass="bg-emerald-100 text-emerald-800"
        />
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
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-emerald-800">
              {match.handover?.completedAt
                ? 'Handover completed! Item marked as Recovered / Returned.'
                : 'Both students accepted! Coordinate meetup and complete QR handover.'}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to={`/chat/${match.id}`}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
              >
                Open Chat
              </Link>
              <Link
                to={`/handover/${match.id}`}
                className="rounded-md bg-blue-900 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {match.handover?.completedAt ? 'View Handover' : 'QR Handover'}
              </Link>
            </div>
          </div>
        ) : match.status === 'rejected' ? (
          <p className="text-sm text-gray-600">Match declined. Chat is unavailable.</p>
        ) : isLostRole ? (
          match.myDecision === 'accepted' ? (
            <p className="text-sm font-medium text-blue-900">
              You accepted this match. Notification sent to {match.otherUserName} for confirmation.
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
          )
        ) : match.otherDecision !== 'accepted' ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-600">
              Waiting for {match.otherUserName} (lost-item owner) to accept first.
            </p>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onRespond(match.id, 'rejected')}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              Reject
            </button>
          </div>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-blue-900">
              {match.otherUserName} accepted this match! Confirm to connect.
            </p>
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
          </div>
        )}
      </div>
    </article>
  )
}

export default function DashboardPage() {
  const { user, token } = useAuth()
  const { matchSyncTick, refreshNotifications } = useNotifications()
  const [lostItems, setLostItems] = useState([])
  const [foundItems, setFoundItems] = useState([])
  const [matches, setMatches] = useState([])
  const [matchPage, setMatchPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyMatchId, setBusyMatchId] = useState('')

  const fetchAllData = useCallback(async () => {
    const [itemsData, matchesData] = await Promise.all([
      fetchMyItems(token),
      fetchMyMatches(token),
    ])
    return { itemsData, matchesData }
  }, [token])

  const loadDashboard = useCallback(async () => {
    try {
      const { itemsData, matchesData } = await fetchAllData()
      setLostItems(itemsData.lostItems || [])
      setFoundItems(itemsData.foundItems || [])
      setMatches(matchesData.matches || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [fetchAllData])

  useEffect(() => {
    let active = true

    fetchAllData()
      .then(({ itemsData, matchesData }) => {
        if (!active) return
        setLostItems(itemsData.lostItems || [])
        setFoundItems(itemsData.foundItems || [])
        setMatches(matchesData.matches || [])
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchAllData, matchSyncTick])

  async function handleDeleteItem(itemId) {
    setError('')
    try {
      await deleteMyItem(itemId, token)
      await Promise.all([loadDashboard(), refreshNotifications()])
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
      await loadDashboard()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyMatchId('')
    }
  }

  const totalMatchPages = Math.max(1, Math.ceil(matches.length / MATCHES_PER_PAGE))
  const currentMatchPage = Math.min(matchPage, totalMatchPages)
  const matchStartIndex = (currentMatchPage - 1) * MATCHES_PER_PAGE
  const paginatedMatches = matches.slice(
    matchStartIndex,
    matchStartIndex + MATCHES_PER_PAGE,
  )

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <Navbar />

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
            className="mt-6 flex items-center justify-between gap-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="font-semibold text-red-900 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <p className="mt-8 text-base text-gray-600">Loading your dashboard...</p>
        ) : (
          <div className="mt-8 space-y-10">
            {matches.length > 0 && (
              <section>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-2xl font-bold text-gray-900">Possible Matches</h2>
                  <p className="text-sm text-gray-600">
                    Showing {matchStartIndex + 1}&ndash;
                    {Math.min(matchStartIndex + MATCHES_PER_PAGE, matches.length)} of{' '}
                    {matches.length}
                  </p>
                </div>

                <div className="mt-4 space-y-5">
                  {paginatedMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      onRespond={handleRespondMatch}
                      busyMatchId={busyMatchId}
                    />
                  ))}
                </div>

                {totalMatchPages > 1 && (
                  <nav
                    aria-label="Possible matches pagination"
                    className="mt-6 flex flex-wrap items-center justify-center gap-2"
                  >
                    <button
                      type="button"
                      disabled={currentMatchPage === 1}
                      onClick={() => setMatchPage(currentMatchPage - 1)}
                      className="rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>

                    {Array.from({ length: totalMatchPages }, (_, idx) => idx + 1).map(
                      (pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setMatchPage(pageNum)}
                          aria-current={pageNum === currentMatchPage ? 'page' : undefined}
                          className={`rounded-md px-3.5 py-2 text-sm font-semibold ${
                            pageNum === currentMatchPage
                              ? 'bg-blue-900 text-white'
                              : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ),
                    )}

                    <button
                      type="button"
                      disabled={currentMatchPage === totalMatchPages}
                      onClick={() => setMatchPage(currentMatchPage + 1)}
                      className="rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </section>
            )}

            <section>
              <h2 className="text-2xl font-bold text-gray-900">My Lost Items</h2>
              {lostItems.length === 0 ? (
                <p className="mt-3 text-base text-gray-600">No lost items submitted yet.</p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {lostItems.map((item) => (
                    <ItemCard key={item._id} item={item} onDelete={handleDeleteItem} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900">My Found Items</h2>
              {foundItems.length === 0 ? (
                <p className="mt-3 text-base text-gray-600">No found items submitted yet.</p>
              ) : (
                <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {foundItems.map((item) => (
                    <ItemCard key={item._id} item={item} onDelete={handleDeleteItem} />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
