/**
 * Parses and normalizes allowed CORS origins from CLIENT_URL (stripping trailing slashes).
 */
export function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || 'http://localhost:5173'
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}
