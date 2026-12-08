import { Server } from 'socket.io'
import Match from '../models/Match.js'
import User from '../models/User.js'
import { parseCookieToken, verifyAuthToken } from '../utils/jwt.js'
import { getAllowedOrigins } from './cors.js'

let ioInstance = null

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  })

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        parseCookieToken(socket.handshake.headers?.cookie)

      if (!token) {
        return next(new Error('Authentication required'))
      }

      const decoded = verifyAuthToken(token)
      const user = await User.findById(decoded.id).select('+tokenVersion')
      if (!user || decoded.tokenVersion !== user.tokenVersion) {
        return next(new Error('Invalid session'))
      }

      socket.userId = user._id.toString()
      return next()
    } catch {
      return next(new Error('Authentication failed'))
    }
  })

  ioInstance.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`)
    }

    socket.on('chat:join', async (matchId) => {
      if (!matchId || !socket.userId) return
      try {
        const match = await Match.findById(matchId).select('lostUser foundUser status')
        if (!match) return
        const isParticipant =
          match.lostUser.toString() === socket.userId ||
          match.foundUser.toString() === socket.userId

        if (isParticipant && match.status === 'accepted') {
          socket.join(`match:${matchId}`)
        }
      } catch {
        // Ignore invalid matchId
      }
    })

    socket.on('chat:leave', (matchId) => {
      if (matchId) socket.leave(`match:${matchId}`)
    })
  })

  return ioInstance
}

export function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return
  ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload)
}

export function emitToMatch(matchId, eventName, payload) {
  if (!ioInstance || !matchId) return
  ioInstance.to(`match:${matchId.toString()}`).emit(eventName, payload)
}
