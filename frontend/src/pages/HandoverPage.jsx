import jsQR from 'jsqr'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/useAuth'
import { resolveSocketUrl } from '../services/apiClient'
import {
  confirmHandover,
  fetchHandoverStatus,
  generateHandoverQr,
  scanHandoverQr,
} from '../services/handoverService'

const SOCKET_URL = resolveSocketUrl()

function formatMinSec(ms) {
  if (ms <= 0) return '00:00'
  const totalSec = Math.ceil(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function HandoverPage() {
  const { matchId } = useParams()
  const { token } = useAuth()

  const [match, setMatch] = useState(null)
  const [qrData, setQrData] = useState(null)
  const [qrExpiredNotice, setQrExpiredNotice] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [cameraActive, setCameraActive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const scanningLockRef = useRef(false)

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    scanningLockRef.current = false
    setCameraActive(false)
  }, [])

  const refreshStatus = useCallback(async () => {
    const data = await fetchHandoverStatus(matchId, token)
    setMatch(data.match)
  }, [matchId, token])

  useEffect(() => {
    let active = true

    fetchHandoverStatus(matchId, token)
      .then((data) => {
        if (active) setMatch(data.match)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      stopCamera()
    }
  }, [matchId, token, stopCamera])

  useEffect(() => {
    if (!token || !match) return undefined

    const socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
    })

    socket.emit('chat:join', matchId)

    socket.on('handover:updated', () => {
      refreshStatus().catch(() => {})
    })

    return () => {
      socket.emit('chat:leave', matchId)
      socket.disconnect()
    }
  }, [token, match, matchId, refreshStatus])

  useEffect(() => {
    if (!qrData?.expiresAt) return undefined

    const timer = setInterval(() => {
      const current = Date.now()
      setNowMs(current)
      if (current >= new Date(qrData.expiresAt).getTime()) {
        setQrData(null)
        setQrExpiredNotice(true)
        clearInterval(timer)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [qrData?.expiresAt])

  const verifyScannedPayload = useCallback(
    async (rawPayload) => {
      const cleaned = rawPayload?.trim()
      if (!cleaned || scanningLockRef.current) return

      scanningLockRef.current = true
      setError('')
      setBusy(true)
      try {
        const data = await scanHandoverQr(matchId, cleaned, token)
        setMatch(data.match)
        stopCamera()
      } catch (err) {
        setError(err.message)
        scanningLockRef.current = false
      } finally {
        setBusy(false)
      }
    },
    [matchId, token, stopCamera],
  )

  useEffect(() => {
    if (!cameraActive || !streamRef.current) return undefined

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return undefined

    video.srcObject = streamRef.current
    video.play().catch(() => {})

    const ctx = canvas.getContext('2d', { willReadFrequently: true })

    const tick = () => {
      if (!streamRef.current) return
      if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        })
        if (code?.data) {
          verifyScannedPayload(code.data)
          return
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [cameraActive, verifyScannedPayload])

  async function handleGenerateQr() {
    setError('')
    setQrExpiredNotice(false)
    setBusy(true)
    try {
      const data = await generateHandoverQr(matchId, token)
      setNowMs(Date.now())
      setQrData(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleStartCamera() {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setCameraActive(true)
    } catch {
      setError('Unable to access camera. Allow camera permission or upload a QR image below.')
      stopCamera()
    }
  }

  async function handleScanImageFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError('')
    const imgUrl = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      URL.revokeObjectURL(imgUrl)
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const code = jsQR(imageData.data, imageData.width, imageData.height)
      if (!code?.data) {
        setError('Could not detect a valid QR code in that image.')
        return
      }
      verifyScannedPayload(code.data)
    }

    img.onerror = () => {
      URL.revokeObjectURL(imgUrl)
      setError('Unable to read the selected image file.')
    }

    img.src = imgUrl
  }

  async function handleConfirmHandover() {
    setError('')
    setBusy(true)
    try {
      const data = await confirmHandover(matchId, token)
      setMatch(data.match)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const qrRemainingMs = qrData?.expiresAt
    ? Math.max(0, new Date(qrData.expiresAt).getTime() - nowMs)
    : 0
  const handover = match?.handover || {}
  const isFoundRole = match?.role === 'found'
  const myConfirmed = isFoundRole ? handover.foundConfirmed : handover.lostConfirmed
  const isCompleted = Boolean(handover.completedAt)

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 sm:px-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link to="/dashboard" className="text-base font-medium text-blue-900 hover:underline">
            &larr; Back to Dashboard
          </Link>
          {match && (
            <Link
              to={`/chat/${matchId}`}
              className="text-base font-medium text-blue-900 hover:underline"
            >
              Open Chat
            </Link>
          )}
        </div>

        {loading ? (
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-base text-gray-600">
            Loading handover details...
          </div>
        ) : !match ? (
          <div className="rounded-lg border border-red-200 bg-white p-8">
            <h1 className="text-xl font-bold text-gray-900">Handover Unavailable</h1>
            <p className="mt-2 text-base text-red-700">{error || 'Unable to load handover.'}</p>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-lg border border-gray-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                    QR Code Handover
                  </h1>
                  <p className="mt-1 text-base text-gray-600">
                    {match.lostItem?.itemName} &harr; {match.foundItem?.itemName} (with{' '}
                    <strong>{match.otherUserName}</strong>)
                  </p>
                </div>

                <span
                  className={`rounded px-3 py-1 text-sm font-semibold ${
                    isCompleted
                      ? 'bg-emerald-100 text-emerald-800'
                      : handover.qrVerified
                        ? 'bg-blue-100 text-blue-900'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isCompleted
                    ? isFoundRole
                      ? 'Returned'
                      : 'Recovered'
                    : handover.qrVerified
                      ? 'QR Verified'
                      : 'Awaiting QR Scan'}
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              {!handover.qrVerified ? (
                isFoundRole ? (
                  <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-6">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Step 1: Generate 2-Minute Handover QR
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Let {match.otherUserName} scan this QR inside CampusFind&apos;s scanner. It
                      hides automatically after 2 minutes.
                    </p>

                    {qrData && qrRemainingMs > 0 ? (
                      <div className="mt-5 flex flex-col items-center rounded-md border border-gray-200 bg-white p-6">
                        <span className="rounded bg-blue-900 px-3 py-1 text-sm font-semibold text-white">
                          Expires in {formatMinSec(qrRemainingMs)}
                        </span>
                        <img
                          src={qrData.qrDataUrl}
                          alt="CampusFind handover QR code"
                          className="mt-4 h-60 w-60 rounded border border-gray-200"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleGenerateQr}
                          className="mt-4 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
                        >
                          Generate New QR
                        </button>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-3">
                        {qrExpiredNotice && (
                          <p className="text-sm font-medium text-amber-800">
                            QR code expired after 2 minutes and was removed from screen. Generate a
                            new one below.
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleGenerateQr}
                          className="rounded-md bg-blue-900 px-5 py-2.5 text-base font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                        >
                          {busy ? 'Generating...' : 'Generate 2-Min QR Code'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-6">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Step 1: Scan Finder&apos;s QR Code
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Use CampusFind&apos;s camera scanner below to scan {match.otherUserName}
                      &apos;s 2-minute QR code and store verification.
                    </p>

                    <div className="mt-5 space-y-4">
                      {!cameraActive ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleStartCamera}
                            className="rounded-md bg-blue-900 px-5 py-2.5 text-base font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                          >
                            Open QR Scanner
                          </button>

                          <label className="cursor-pointer rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-100">
                            Scan QR Image
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleScanImageFile}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <video
                            ref={videoRef}
                            playsInline
                            muted
                            className="w-full max-w-sm rounded-md border border-gray-300 bg-black"
                          />
                          <canvas ref={canvasRef} className="hidden" />
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-sm font-medium text-blue-900">
                              Point camera at the QR code...
                            </span>
                            <button
                              type="button"
                              onClick={stopCamera}
                              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                            >
                              Stop Scanner
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-6">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Step 2: Both Students Confirm Handover
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    QR scan verified and saved. Both students must confirm below to complete the
                    recovery.
                  </p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-md border border-gray-200 bg-white p-4">
                      <p className="text-xs font-semibold uppercase text-gray-500">
                        Lost-Item Owner
                      </p>
                      <p className="mt-1 text-base font-semibold text-gray-900">
                        {handover.lostConfirmed ? 'Confirmed' : 'Pending confirmation'}
                      </p>
                    </div>
                    <div className="rounded-md border border-gray-200 bg-white p-4">
                      <p className="text-xs font-semibold uppercase text-gray-500">Finder</p>
                      <p className="mt-1 text-base font-semibold text-gray-900">
                        {handover.foundConfirmed ? 'Confirmed' : 'Pending confirmation'}
                      </p>
                    </div>
                  </div>

                  {isCompleted ? (
                    <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-base font-medium text-emerald-900">
                      Both students confirmed! This item is now marked as{' '}
                      {isFoundRole ? 'Returned' : 'Recovered'}.
                    </div>
                  ) : myConfirmed ? (
                    <p className="mt-5 text-base font-medium text-blue-900">
                      You confirmed the handover. Waiting for {match.otherUserName} to confirm.
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConfirmHandover}
                      className="mt-5 rounded-md bg-blue-900 px-5 py-2.5 text-base font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                    >
                      {busy ? 'Confirming...' : 'Confirm Handover Completed'}
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
