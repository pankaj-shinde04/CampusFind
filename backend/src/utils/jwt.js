import jwt from 'jsonwebtoken'

export const AUTH_COOKIE_NAME = 'campusfind_token'

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret) {
    throw new Error('JWT_SECRET is missing in environment variables.')
  }
  return secret
}

/**
 * Signs a short/medium-lived JWT containing the student's id and tokenVersion.
 */
export function signAuthToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      tokenVersion: user.tokenVersion ?? 0,
    },
    getJwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    },
  )
}

/**
 * Verifies a JWT signature and returns its decoded payload.
 */
export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret())
}

/**
 * Builds HttpOnly cookie options for auth tokens.
 */
export function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  }
}

/**
 * Extracts a named cookie value from the raw Cookie header without extra middleware.
 */
export function parseCookieToken(cookieHeader, cookieName = AUTH_COOKIE_NAME) {
  if (!cookieHeader) return null
  const pairs = cookieHeader.split(';')
  for (const pair of pairs) {
    const idx = pair.indexOf('=')
    if (idx === -1) continue
    const key = pair.slice(0, idx).trim()
    if (key === cookieName) {
      return decodeURIComponent(pair.slice(idx + 1).trim())
    }
  }
  return null
}

/**
 * Extracts JWT from Authorization Bearer header or HttpOnly cookie.
 */
export function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  return parseCookieToken(req.headers.cookie)
}
