import { Router } from 'express'
import { getChatRoom, sendChatMessage } from '../controllers/chatController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect)

router.get('/:matchId', getChatRoom)
router.post('/:matchId/messages', sendChatMessage)

export default router
