import User from '../models/User.js'
import { extractTokenFromRequest, verifyAuthToken } from '../utils/jwt.js'

/**
 * Protects private routes by verifying the JWT and matching tokenVersion in MongoDB.
 */
export async function protect(req, res, next) {
  try {
    const token = extractTokenFromRequest(req)
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' })
    }

    const decoded = verifyAuthToken(token)
    const user = await User.findById(decoded.id).select('+tokenVersion')

    if (!user || decoded.tokenVersion !== user.tokenVersion) {
      return res.status(401).json({ message: 'Session is no longer valid. Please log in again.' })
    }

    req.user = user
    return next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token. Please log in again.' })
  }
}
