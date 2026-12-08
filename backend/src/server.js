import 'dotenv/config'
import mongoose from 'mongoose'
import http from 'node:http'
import app from './app.js'
import { connectDB } from './config/db.js'
import { initSocket } from './config/socket.js'

const PORT = process.env.PORT || 5000

mongoose.connection.on('error', (error) => {
  console.error('MongoDB connection error:', error.message)
})

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason)
})

async function startServer() {
  if (!process.env.JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET is missing in environment variables.')
  }

  await connectDB()

  const httpServer = http.createServer(app)
  initSocket(httpServer)

  httpServer.listen(PORT, () => {
    console.log(`CampusFind server running on port ${PORT}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start server:', error.message)
  process.exit(1)
})
