import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/useAuth'
import { resolveSocketUrl } from '../services/apiClient'
import { fetchChatRoom, sendChatMessage } from '../services/chatService'

const SOCKET_URL = resolveSocketUrl()

export default function ChatPage() {
  const { matchId } = useParams()
  const { user, token } = useAuth()

  const [match, setMatch] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const bottomRef = useRef(null)

  useEffect(() => {
    let active = true

    fetchChatRoom(matchId, token)
      .then((data) => {
        if (!active) return
        setMatch(data.match)
        setMessages(data.messages || [])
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
  }, [matchId, token])

  useEffect(() => {
    if (!token || !match) return undefined

    const socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
    })

    socket.emit('chat:join', matchId)

    socket.on('chat:message', ({ message }) => {
      if (!message || message.match !== matchId) return
      setMessages((prev) => {
        if (prev.some((m) => m._id === message._id)) return prev
        return [...prev, message]
      })
    })

    return () => {
      socket.emit('chat:leave', matchId)
      socket.disconnect()
    }
  }, [token, match, matchId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function handleSend(event) {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || sending) return

    setError('')
    setSending(true)
    try {
      const data = await sendChatMessage(matchId, trimmed, token)
      setMessages((prev) => {
        if (prev.some((m) => m._id === data.message._id)) return prev
        return [...prev, data.message]
      })
      setText('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-8 sm:px-10">
        <div className="mb-4">
          <Link to="/dashboard" className="text-base font-medium text-blue-900 hover:underline">
            &larr; Back to Dashboard
          </Link>
        </div>

        {loading ? (
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-base text-gray-600">
            Loading chat room...
          </div>
        ) : !match ? (
          <div className="rounded-lg border border-red-200 bg-white p-8">
            <h1 className="text-xl font-bold text-gray-900">Chat Unavailable</h1>
            <p className="mt-2 text-base text-red-700">{error || 'Unable to open this chat.'}</p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 bg-gray-50 px-6 py-4">
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Chat with {match.otherUserName}
                </h1>
                <p className="mt-0.5 text-sm text-gray-600">
                  {match.lostItem?.itemName} &harr; {match.foundItem?.itemName}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-md bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800">
                  {match.handover?.completedAt ? 'Recovered' : 'Match Accepted'}
                </span>
                <Link
                  to={`/handover/${matchId}`}
                  className="rounded-md bg-blue-900 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  QR Handover
                </Link>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-800"
              >
                {error}
              </div>
            )}

            <div className="min-h-[340px] max-h-[520px] flex-1 space-y-3 overflow-y-auto bg-gray-50/50 p-6">
              {messages.length === 0 ? (
                <p className="py-12 text-center text-base text-gray-500">
                  No messages yet. Say hello to verify item details and pick a campus meetup spot.
                </p>
              ) : (
                messages.map((msg) => {
                  const senderId =
                    typeof msg.sender === 'object' ? msg.sender?._id : msg.sender
                  const isMine = senderId === user?.id
                  const senderName =
                    typeof msg.sender === 'object' ? msg.sender?.name : 'Student'

                  return (
                    <div
                      key={msg._id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <span className="mb-1 text-xs font-medium text-gray-500">
                        {isMine ? 'You' : senderName} &middot;{' '}
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <div
                        className={`max-w-[80%] rounded-lg px-4 py-2.5 text-base ${
                          isMine
                            ? 'bg-blue-900 text-white'
                            : 'border border-gray-200 bg-white text-gray-900'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-3 border-t border-gray-200 bg-white p-4"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={sending}
                placeholder="Type a message to coordinate meetup..."
                maxLength={1000}
                className="flex-1 rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="rounded-md bg-blue-900 px-5 py-2.5 text-base font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? 'Sending...' : 'Send'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
