import crypto from 'node:crypto'
import QRCode from 'qrcode'
import { emitToMatch, emitToUser } from '../config/socket.js'
import Item from '../models/Item.js'
import Match from '../models/Match.js'
import Notification from '../models/Notification.js'
import { serializeMatch } from './matchController.js'

const QR_TTL_SECONDS = 120

function hashQrPayload(payload) {
  return crypto.createHash('sha256').update(payload).digest('hex')
}

function hashesMatch(hashA, hashB) {
  if (!hashA || !hashB || hashA.length !== hashB.length) return false
  return crypto.timingSafeEqual(Buffer.from(hashA, 'hex'), Buffer.from(hashB, 'hex'))
}

async function loadAcceptedMatchForUser(matchId, userId, includeQrHash = false) {
  let query = Match.findById(matchId)
    .populate('lostItem')
    .populate('foundItem')
    .populate('lostUser', 'name')
    .populate('foundUser', 'name')

  if (includeQrHash) {
    query = query.select('+handover.activeQrHash')
  }

  const match = await query

  if (!match) {
    return { status: 404, error: 'Match not found.' }
  }

  const isLostUser = match.lostUser?._id.toString() === userId
  const isFoundUser = match.foundUser?._id.toString() === userId

  if (!isLostUser && !isFoundUser) {
    return { status: 403, error: 'You are not authorized for this handover.' }
  }

  if (match.status !== 'accepted') {
    return {
      status: 403,
      error: 'Handover is only available after both students accept the match.',
    }
  }

  return { match, isLostUser, isFoundUser }
}

/**
 * GET /api/handover/:matchId
 * Returns current handover progress.
 */
export async function getHandoverStatus(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const result = await loadAcceptedMatchForUser(req.params.matchId, userId)
    if (result.error) {
      return res.status(result.status).json({ message: result.error })
    }

    return res.status(200).json({ match: serializeMatch(result.match, userId) })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/handover/:matchId/qr
 * Finder generates a 2-minute CampusFind-only QR code (image is never stored in DB).
 */
export async function generateHandoverQr(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const result = await loadAcceptedMatchForUser(req.params.matchId, userId)
    if (result.error) {
      return res.status(result.status).json({ message: result.error })
    }

    if (!result.isFoundUser) {
      return res.status(403).json({
        message: 'Only the student who found the item can generate the handover QR code.',
      })
    }

    if (result.match.handover?.qrVerified) {
      return res.status(400).json({
        message: 'Handover QR has already been verified. Both students can now confirm.',
      })
    }

    const qrPayload = `CAMPUSFIND_QR:${crypto.randomBytes(24).toString('hex')}`
    const expiresAt = new Date(Date.now() + QR_TTL_SECONDS * 1000)

    result.match.handover.activeQrHash = hashQrPayload(qrPayload)
    result.match.handover.qrExpiresAt = expiresAt
    await result.match.save()

    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 280,
      margin: 2,
    })

    return res.status(200).json({
      qrDataUrl,
      expiresAt: expiresAt.toISOString(),
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/handover/:matchId/scan
 * Lost-item student scans the QR code using CampusFind's scanner; scan verification is stored in DB.
 */
export async function scanHandoverQr(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const body = req.body || {}
    const qrPayload = (body.qrData || body.qrToken || '').trim()

    if (!qrPayload) {
      return res.status(400).json({ message: 'Scanned QR data is required.' })
    }

    const result = await loadAcceptedMatchForUser(req.params.matchId, userId, true)
    if (result.error) {
      return res.status(result.status).json({ message: result.error })
    }

    if (!result.isLostUser) {
      return res.status(403).json({
        message: 'Only the receiving student (lost-item owner) can scan this QR code.',
      })
    }

    const { match } = result
    if (match.handover?.qrVerified) {
      return res.status(400).json({ message: 'QR code has already been verified.' })
    }

    if (!match.handover?.activeQrHash || !match.handover?.qrExpiresAt) {
      return res.status(400).json({
        message: 'No active QR code found. Ask the finder to generate a QR code.',
      })
    }

    if (Date.now() >= match.handover.qrExpiresAt.getTime()) {
      match.handover.activeQrHash = ''
      match.handover.qrExpiresAt = null
      await match.save()
      return res.status(400).json({
        message: 'QR code expired after 2 minutes. Ask the finder to generate a new QR.',
      })
    }

    const incomingHash = hashQrPayload(qrPayload)
    if (!hashesMatch(incomingHash, match.handover.activeQrHash)) {
      return res.status(400).json({
        message: 'Invalid QR code for this match. Please scan the latest QR code.',
      })
    }

    // Store scan verification in MongoDB and clear temporary hash
    match.handover.qrVerified = true
    match.handover.qrVerifiedAt = new Date()
    match.handover.scannedBy = req.user._id
    match.handover.activeQrHash = ''
    match.handover.qrExpiresAt = null
    await match.save()

    const matchId = match._id.toString()
    const finderId = match.foundUser._id
    const notif = await Notification.create({
      user: finderId,
      match: match._id,
      item: match.foundItem._id,
      title: 'Handover QR verified',
      message: `${req.user.name} scanned and verified the QR code for "${match.foundItem.itemName}". Please confirm handover to complete recovery.`,
    })

    emitToUser(finderId, 'notification:new', { notification: notif })
    emitToUser(finderId, 'handover:updated', { matchId })
    emitToMatch(matchId, 'handover:updated', { matchId })

    return res.status(200).json({ match: serializeMatch(match, userId) })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/handover/:matchId/confirm
 * Both students confirm successful handover after QR verification.
 */
export async function confirmHandover(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const result = await loadAcceptedMatchForUser(req.params.matchId, userId)
    if (result.error) {
      return res.status(result.status).json({ message: result.error })
    }

    const { match, isLostUser } = result
    if (!match.handover?.qrVerified) {
      return res.status(400).json({
        message: 'QR code must be scanned and verified before confirming handover.',
      })
    }

    if (isLostUser) {
      match.handover.lostConfirmed = true
    } else {
      match.handover.foundConfirmed = true
    }

    const bothConfirmed =
      match.handover.lostConfirmed && match.handover.foundConfirmed

    if (bothConfirmed && !match.handover.completedAt) {
      match.handover.completedAt = new Date()
      await Item.findByIdAndUpdate(match.lostItem._id, { status: 'Recovered' })
      await Item.findByIdAndUpdate(match.foundItem._id, { status: 'Returned' })
      match.lostItem.status = 'Recovered'
      match.foundItem.status = 'Returned'
    }

    await match.save()

    const matchId = match._id.toString()
    const otherUserId = isLostUser ? match.foundUser._id : match.lostUser._id
    const relatedItemId = isLostUser ? match.foundItem._id : match.lostItem._id

    if (bothConfirmed) {
      const [nLost, nFound] = await Notification.insertMany([
        {
          user: match.lostUser._id,
          match: match._id,
          item: match.lostItem._id,
          title: 'Item marked as Recovered',
          message: `Handover confirmed by both students for "${match.lostItem.itemName}".`,
        },
        {
          user: match.foundUser._id,
          match: match._id,
          item: match.foundItem._id,
          title: 'Item marked as Returned',
          message: `Handover confirmed by both students for "${match.foundItem.itemName}".`,
        },
      ])
      emitToUser(match.lostUser._id, 'notification:new', { notification: nLost })
      emitToUser(match.foundUser._id, 'notification:new', { notification: nFound })
    } else {
      const notif = await Notification.create({
        user: otherUserId,
        match: match._id,
        item: relatedItemId,
        title: 'Handover confirmation pending yours',
        message: `${req.user.name} confirmed the handover. Confirm on your side to mark the item recovered.`,
      })
      emitToUser(otherUserId, 'notification:new', { notification: notif })
    }

    emitToUser(otherUserId, 'handover:updated', { matchId })
    emitToUser(otherUserId, 'match:updated', { matchId })
    emitToMatch(matchId, 'handover:updated', { matchId })

    return res.status(200).json({ match: serializeMatch(match, userId) })
  } catch (error) {
    return next(error)
  }
}
