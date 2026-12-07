import { Server } from 'socket.io'
import User from '../models/User.js'
import { parseCookieToken, verifyAuthToken } from '../utils/jwt.js'

let ioInstance = null

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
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
  })

  return ioInstance
}

export function emitToUser(userId, eventName, payload) {
  if (!ioInstance || !userId) return
  ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload)
}
