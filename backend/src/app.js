import cors from 'cors'
import express from 'express'
import multer from 'multer'
import path from 'node:path'
import authRoutes from './routes/authRoutes.js'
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
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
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

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' })
})

app.use((err, req, res, next) => {
  void next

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
    return res.status(400).json({ message: 'Invalid item ID.' })
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Account already exists.' })
  }

  const statusCode = err.statusCode || 500
  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err.message || 'Internal server error.'

  return res.status(statusCode).json({ message })
})

export default app
