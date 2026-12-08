import cors from 'cors'
import express from 'express'
import multer from 'multer'
import path from 'node:path'
import { getAllowedOrigins } from './config/cors.js'
import authRoutes from './routes/authRoutes.js'
import chatRoutes from './routes/chatRoutes.js'
import handoverRoutes from './routes/handoverRoutes.js'
import itemRoutes from './routes/itemRoutes.js'
import matchRoutes from './routes/matchRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'

const app = express()

app.disable('x-powered-by')

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  next()
})

app.use(
  cors({
    origin: getAllowedOrigins(),
    credentials: true,
  }),
)

app.use(express.json({ limit: '1mb' }))
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')))

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'campusfind-backend' })
})

app.use('/api/auth', authRoutes)
app.use('/api/items', itemRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/handover', handoverRoutes)

app.use((req, res) => {
  res.status(404).json({ message: 'API route not found.' })
})

app.use((err, req, res, next) => {
  void next

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON request body.' })
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image size must be 5 MB or less.'
        : err.message
    return res.status(400).json({ message })
  }

  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0]?.message || 'Validation failed.'
    return res.status(400).json({ message: firstError })
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format.' })
  }

  if (err.code === 11000) {
    const duplicateMessage = err.keyPattern?.email
      ? 'An account with this email already exists.'
      : 'Duplicate record already exists.'
    return res.status(409).json({ message: duplicateMessage })
  }

  const statusCode = err.statusCode || err.status || 500
  if (statusCode >= 500) {
    console.error('[Server Error]', err)
  }

  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err.message || 'Internal server error.'

  return res.status(statusCode).json({ message })
})

export default app
