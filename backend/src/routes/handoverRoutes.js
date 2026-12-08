import { Router } from 'express'
import {
  confirmHandover,
  generateHandoverQr,
  getHandoverStatus,
  scanHandoverQr,
} from '../controllers/handoverController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.use(protect)

router.get('/:matchId', getHandoverStatus)
router.post('/:matchId/qr', generateHandoverQr)
router.post('/:matchId/scan', scanHandoverQr)
router.post('/:matchId/confirm', confirmHandover)

export default router
