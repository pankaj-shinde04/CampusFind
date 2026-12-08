import User from '../models/User.js'
import {
  AUTH_COOKIE_NAME,
  extractTokenFromRequest,
  getAuthCookieOptions,
  signAuthToken,
  verifyAuthToken,
} from '../utils/jwt.js'

function sendAuthResponse(res, statusCode, user) {
  const token = signAuthToken(user)
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions())

  return res.status(statusCode).json({
    user: user.toSafeJSON(),
    token,
  })
}

/**
 * POST /api/auth/register
 * Validates input, checks duplicate email, creates a new user, and issues a JWT.
 */
export async function registerUser(req, res, next) {
  try {
    const body = req.body || {}
    const name = body.name?.trim()
    const email = body.email?.trim().toLowerCase()
    const password = body.password

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' })
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' })
    }

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res
        .status(409)
        .json({ message: 'An account with this email already exists.' })
    }

    const user = await User.create({ name, email, password })
    return sendAuthResponse(res, 201, user)
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/auth/login
 * Verifies the user exists in MongoDB and validates the hashed password.
 */
export async function loginUser(req, res, next) {
  try {
    const body = req.body || {}
    const email = body.email?.trim().toLowerCase()
    const password = body.password

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' })
    }

    const user = await User.findOne({ email }).select('+password +tokenVersion')
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    const isPasswordValid = await user.comparePassword(password)
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    return sendAuthResponse(res, 200, user)
  } catch (error) {
    return next(error)
  }
}

/**
 * POST /api/auth/logout
 * Revokes active JWTs for the current user via tokenVersion bump and clears the auth cookie.
 */
export async function logoutUser(req, res, next) {
  try {
    const token = extractTokenFromRequest(req)
    if (token) {
      try {
        const decoded = verifyAuthToken(token)
        if (decoded?.id) {
          await User.findByIdAndUpdate(decoded.id, { $inc: { tokenVersion: 1 } })
        }
      } catch {
        // Ignore invalid/expired token on logout and still clear cookie
      }
    }

    const cookieOptions = getAuthCookieOptions()
    delete cookieOptions.maxAge
    res.clearCookie(AUTH_COOKIE_NAME, cookieOptions)

    return res.status(200).json({ message: 'Logged out successfully.' })
  } catch (error) {
    return next(error)
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile.
 */
export async function getCurrentUser(req, res) {
  return res.status(200).json({ user: req.user.toSafeJSON() })
}
