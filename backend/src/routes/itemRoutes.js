import { Router } from 'express'
import {
  createFoundItem,
  createLostItem,
  deleteMyItem,
  getMyItems,
} from '../controllers/itemController.js'
import { protect } from '../middleware/authMiddleware.js'
import { uploadSingleImage } from '../middleware/uploadMiddleware.js'

const router = Router()

router.use(protect)

router.get('/my', getMyItems)
router.post('/lost', uploadSingleImage, createLostItem)
router.post('/found', uploadSingleImage, createFoundItem)
router.delete('/:id', deleteMyItem)

export default router
