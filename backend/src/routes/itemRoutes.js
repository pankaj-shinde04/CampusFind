import { Router } from 'express'
import {
  createFoundItem,
  createLostItem,
  deleteMyItem,
  getMyItemById,
  getMyItems,
  updateMyItem,
} from '../controllers/itemController.js'
import { protect } from '../middleware/authMiddleware.js'
import { uploadSingleImage } from '../middleware/uploadMiddleware.js'

const router = Router()

router.use(protect)

router.get('/my', getMyItems)
router.get('/:id', getMyItemById)
router.post('/lost', uploadSingleImage, createLostItem)
router.post('/found', uploadSingleImage, createFoundItem)
router.put('/:id', uploadSingleImage, updateMyItem)
router.delete('/:id', deleteMyItem)

export default router
