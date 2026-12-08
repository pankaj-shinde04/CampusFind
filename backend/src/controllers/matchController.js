import { emitToUser } from '../config/socket.js'
import Item from '../models/Item.js'
import Match from '../models/Match.js'
import Notification from '../models/Notification.js'

export function serializeMatch(match, currentUserId) {
  const isLostOwner = match.lostUser._id.toString() === currentUserId
  return {
    id: match._id,
    similarityScore: match.similarityScore,
    matchType: match.matchType,
    matchReasons: match.matchReasons,
    status: match.status,
    role: isLostOwner ? 'lost' : 'found',
    myDecision: isLostOwner ? match.lostUserDecision : match.foundUserDecision,
    otherDecision: isLostOwner ? match.foundUserDecision : match.lostUserDecision,
    otherUserName: isLostOwner ? match.foundUser.name : match.lostUser.name,
    lostItem: match.lostItem,
    foundItem: match.foundItem,
    handover: {
      qrVerified: Boolean(match.handover?.qrVerified),
      qrVerifiedAt: match.handover?.qrVerifiedAt || null,
      qrExpiresAt: match.handover?.qrExpiresAt || null,
      lostConfirmed: Boolean(match.handover?.lostConfirmed),
      foundConfirmed: Boolean(match.handover?.foundConfirmed),
      completedAt: match.handover?.completedAt || null,
    },
    createdAt: match.createdAt,
  }
}

export async function getMyMatches(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const matches = await Match.find({
      $or: [{ lostUser: req.user._id }, { foundUser: req.user._id }],
    })
      .populate('lostItem')
      .populate('foundItem')
      .populate('lostUser', 'name')
      .populate('foundUser', 'name')
      .sort({ similarityScore: -1, createdAt: -1 })

    const serialized = matches
      .filter((m) => m.lostItem && m.foundItem && m.lostUser && m.foundUser)
      .map((m) => serializeMatch(m, userId))

    return res.status(200).json({ matches: serialized })
  } catch (error) {
    return next(error)
  }
}

export async function respondToMatch(req, res, next) {
  try {
    const { decision } = req.body || {}
    if (decision !== 'accepted' && decision !== 'rejected') {
      return res.status(400).json({ message: 'Decision must be accepted or rejected.' })
    }

    const match = await Match.findById(req.params.id)
      .populate('lostItem')
      .populate('foundItem')
      .populate('lostUser', 'name')
      .populate('foundUser', 'name')

    if (!match) {
      return res.status(404).json({ message: 'Match not found.' })
    }

    const userId = req.user._id.toString()
    const isLostUser = match.lostUser._id.toString() === userId
    const isFoundUser = match.foundUser._id.toString() === userId

    if (!isLostUser && !isFoundUser) {
      return res.status(403).json({ message: 'You are not authorized to respond to this match.' })
    }

    if (isFoundUser && decision === 'accepted' && match.lostUserDecision !== 'accepted') {
      return res.status(400).json({
        message: 'Waiting for the lost-item owner to accept this match first.',
      })
    }

    if (isLostUser) {
      match.lostUserDecision = decision
    } else {
      match.foundUserDecision = decision
    }

    if (match.lostUserDecision === 'rejected' || match.foundUserDecision === 'rejected') {
      match.status = 'rejected'
    } else if (
      match.lostUserDecision === 'accepted' &&
      match.foundUserDecision === 'accepted'
    ) {
      match.status = 'accepted'
      await Item.updateMany(
        { _id: { $in: [match.lostItem._id, match.foundItem._id] } },
        { status: 'Match Accepted' },
      )
    } else {
      match.status = 'pending'
    }

    await match.save()

    const otherUserId = isLostUser ? match.foundUser._id : match.lostUser._id
    const relatedItemId = isLostUser ? match.foundItem._id : match.lostItem._id

    if (decision === 'accepted') {
      const notif = await Notification.create({
        user: otherUserId,
        match: match._id,
        item: relatedItemId,
        title:
          match.status === 'accepted'
            ? 'Match accepted — chat is now open'
            : 'Owner accepted the match request',
        message:
          match.status === 'accepted'
            ? `Both students accepted the match for "${match.lostItem.itemName}". You can now chat to arrange handover.`
            : `${req.user.name} confirmed "${match.lostItem.itemName}" matches your found "${match.foundItem.itemName}". Accept to open chat.`,
      })
      emitToUser(otherUserId, 'notification:new', { notification: notif })
    } else if (decision === 'rejected') {
      const notif = await Notification.create({
        user: otherUserId,
        match: match._id,
        item: relatedItemId,
        title: 'Match request declined',
        message: `${req.user.name} declined the match for "${match.lostItem.itemName}".`,
      })
      emitToUser(otherUserId, 'notification:new', { notification: notif })
    }

    emitToUser(otherUserId, 'match:updated', { matchId: match._id })

    return res.status(200).json({ match: serializeMatch(match, userId) })
  } catch (error) {
    return next(error)
  }
}
