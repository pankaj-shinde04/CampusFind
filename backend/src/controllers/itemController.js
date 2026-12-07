import { deleteItemImage, uploadItemImage } from '../config/cloudinary.js'
import Item, { ITEM_CATEGORIES } from '../models/Item.js'
import Match from '../models/Match.js'
import Notification from '../models/Notification.js'
import { findAndNotifyMatches } from '../services/matchingService.js'

async function createItemReport(req, res, next, reportType) {
  try {
    const itemName = req.body.itemName?.trim()
    const category = req.body.category?.trim()
    const description = req.body.description?.trim()
    const location = req.body.location?.trim()
    const itemDateRaw = req.body.itemDate?.trim()

    if (!itemName || !category || !description || !location || !itemDateRaw) {
      return res.status(400).json({
        message: 'Item name, category, description, location, and date are required.',
      })
    }

    if (!ITEM_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Please select a valid category.' })
    }

    const parsedDate = new Date(itemDateRaw)
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Please provide a valid date.' })
    }

    if (reportType === 'found' && !req.file) {
      return res.status(400).json({
        message: 'A photograph is required when reporting a found item.',
      })
    }

    const { imageUrl, imagePublicId, extractedColors, imageAspectRatio } =
      await uploadItemImage(req.file, req)

    const item = await Item.create({
      reporter: req.user._id,
      reportType,
      itemName,
      category,
      description,
      color: req.body.color?.trim() || '',
      brand: req.body.brand?.trim() || '',
      visibleCharacteristics: req.body.visibleCharacteristics?.trim() || '',
      location,
      itemDate: parsedDate,
      approximateTime: req.body.approximateTime?.trim() || '',
      imageUrl,
      imagePublicId,
      extractedColors,
      imageAspectRatio,
      status: reportType === 'found' ? 'Found' : 'Lost',
    })

    const matches = await findAndNotifyMatches(item)
    const updatedItem =
      matches.length > 0 ? await Item.findById(item._id) : item

    return res.status(201).json({
      item: updatedItem,
      matchesFound: matches.length,
    })
  } catch (error) {
    return next(error)
  }
}

export function createLostItem(req, res, next) {
  return createItemReport(req, res, next, 'lost')
}

export function createFoundItem(req, res, next) {
  return createItemReport(req, res, next, 'found')
}

export async function getMyItems(req, res, next) {
  try {
    const items = await Item.find({ reporter: req.user._id }).sort({ createdAt: -1 })
    const lostItems = items.filter((item) => item.reportType === 'lost')
    const foundItems = items.filter((item) => item.reportType === 'found')
    return res.status(200).json({ lostItems, foundItems })
  } catch (error) {
    return next(error)
  }
}

export async function deleteMyItem(req, res, next) {
  try {
    const item = await Item.findOne({
      _id: req.params.id,
      reporter: req.user._id,
    })

    if (!item) {
      return res.status(404).json({ message: 'Item report not found.' })
    }

    const relatedMatches = await Match.find({
      $or: [{ lostItem: item._id }, { foundItem: item._id }],
    }).select('_id')
    const matchIds = relatedMatches.map((m) => m._id)

    if (matchIds.length > 0) {
      await Notification.deleteMany({ match: { $in: matchIds } })
      await Match.deleteMany({ _id: { $in: matchIds } })
    }
    await Notification.deleteMany({ item: item._id })

    await deleteItemImage(item.imagePublicId)
    await item.deleteOne()

    return res.status(200).json({ message: 'Item report deleted.' })
  } catch (error) {
    return next(error)
  }
}
