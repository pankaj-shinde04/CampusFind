import { Router } from 'express'
import { getMyMatches, respondToMatch } from '../controllers/matchController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect)

router.get('/', getMyMatches)
router.post('/:id/respond', respondToMatch)

export default router
