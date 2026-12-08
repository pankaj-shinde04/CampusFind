import { emitToMatch, emitToUser } from '../config/socket.js'
import Match from '../models/Match.js'
import Message from '../models/Message.js'
import { serializeMatch } from './matchController.js'

async function loadAuthorizedChatMatch(matchId, userId) {
  const match = await Match.findById(matchId)
    .populate('lostItem')
    .populate('foundItem')
    .populate('lostUser', 'name')
    .populate('foundUser', 'name')

  if (!match) {
    return { status: 404, error: 'Match not found.' }
  }

  const isLostUser = match.lostUser?._id.toString() === userId
  const isFoundUser = match.foundUser?._id.toString() === userId

  if (!isLostUser && !isFoundUser) {
    return { status: 403, error: 'You are not authorized to access this chat.' }
  }

  if (match.status !== 'accepted') {
    const message =
      match.status === 'rejected'
        ? 'Chat is unavailable because this match was rejected.'
        : 'Chat unlocks only after both students accept the match.'
    return { status: 403, error: message }
  }

  return { match, isLostUser }
}

/**
 * GET /api/chat/:matchId
 * Returns match summary and stored chat messages for an accepted match.
 */
export async function getChatRoom(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const result = await loadAuthorizedChatMatch(req.params.matchId, userId)

    if (result.error) {
      return res.status(result.status).json({ message: result.error })
    }

    const messages = await Message.find({ match: result.match._id })
      .populate('sender', 'name')
      .sort({ createdAt: 1 })

    return res.status(200).json({
      match: serializeMatch(result.match, userId),
      messages,
    })
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/chat/:matchId/messages
 * Stores a chat message in MongoDB and broadcasts it over Socket.IO.
 */
export async function sendChatMessage(req, res, next) {
  try {
    const userId = req.user._id.toString()
    const text = (req.body || {}).text?.trim()

    if (!text) {
      return res.status(400).json({ message: 'Message cannot be empty.' })
    }

    const result = await loadAuthorizedChatMatch(req.params.matchId, userId)
    if (result.error) {
      return res.status(result.status).json({ message: result.error })
    }

    const created = await Message.create({
      match: result.match._id,
      sender: req.user._id,
      text,
    })

    const populated = await created.populate('sender', 'name')

    emitToMatch(result.match._id, 'chat:message', { message: populated })

    const otherUserId = result.isLostUser
      ? result.match.foundUser._id
      : result.match.lostUser._id
    emitToUser(otherUserId, 'chat:message', { message: populated })

    return res.status(201).json({ message: populated })
  } catch (error) {
    return next(error)
  }
}
