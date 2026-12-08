import { deleteItemImage, uploadItemImage } from '../config/cloudinary.js'
import Item, { ITEM_CATEGORIES } from '../models/Item.js'
import Match from '../models/Match.js'
import Message from '../models/Message.js'
import Notification from '../models/Notification.js'
import { findAndNotifyMatches } from '../services/matchingService.js'

function parseItemPayload(body = {}) {
  const itemName = body.itemName?.trim()
  const category = body.category?.trim()
  const description = body.description?.trim()
  const location = body.location?.trim()
  const itemDateRaw = body.itemDate?.trim()

  if (!itemName || !category || !description || !location || !itemDateRaw) {
    return {
      error: 'Item name, category, description, location, and date are required.',
    }
  }

  if (!ITEM_CATEGORIES.includes(category)) {
    return { error: 'Please select a valid category.' }
  }

  const parsedDate = new Date(itemDateRaw)
  if (Number.isNaN(parsedDate.getTime())) {
    return { error: 'Please provide a valid date.' }
  }

  return {
    data: {
      itemName,
      category,
      description,
      color: body.color?.trim() || '',
      brand: body.brand?.trim() || '',
      visibleCharacteristics: body.visibleCharacteristics?.trim() || '',
      location,
      itemDate: parsedDate,
      approximateTime: body.approximateTime?.trim() || '',
    },
  }
}

async function cleanupPendingMatchesForItem(itemId) {
  const pendingMatches = await Match.find({
    $or: [{ lostItem: itemId }, { foundItem: itemId }],
    status: 'pending',
  }).select('_id')

  const matchIds = pendingMatches.map((m) => m._id)
  if (matchIds.length > 0) {
    await Notification.deleteMany({ match: { $in: matchIds } })
    await Match.deleteMany({ _id: { $in: matchIds } })
  }
}

async function createItemReport(req, res, next, reportType) {
  try {
    const parsed = parseItemPayload(req.body)
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error })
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
      ...parsed.data,
      imageUrl,
      imagePublicId,
      extractedColors,
      imageAspectRatio,
      status: reportType === 'found' ? 'Found' : 'Lost',
    })

    let matches = []
    try {
      matches = await findAndNotifyMatches(item)
    } catch (matchError) {
      console.error('Matching error after item creation:', matchError.message)
    }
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

export async function getMyItemById(req, res, next) {
  try {
    const item = await Item.findOne({
      _id: req.params.id,
      reporter: req.user._id,
    })

    if (!item) {
      return res.status(404).json({ message: 'Item report not found.' })
    }

    return res.status(200).json({ item })
  } catch (error) {
    return next(error)
  }
}

export async function updateMyItem(req, res, next) {
  try {
    const item = await Item.findOne({
      _id: req.params.id,
      reporter: req.user._id,
    })

    if (!item) {
      return res.status(404).json({ message: 'Item report not found.' })
    }

    const parsed = parseItemPayload(req.body)
    if (parsed.error) {
      return res.status(400).json({ message: parsed.error })
    }

    Object.assign(item, parsed.data)

    if (req.file) {
      const oldPublicId = item.imagePublicId
      const uploaded = await uploadItemImage(req.file, req)
      item.imageUrl = uploaded.imageUrl
      item.imagePublicId = uploaded.imagePublicId
      item.extractedColors = uploaded.extractedColors
      item.imageAspectRatio = uploaded.imageAspectRatio
      await deleteItemImage(oldPublicId)
    } else if (req.body.removeImage === 'true') {
      if (item.reportType === 'found') {
        return res.status(400).json({
          message: 'A photograph is required for found items.',
        })
      }
      await deleteItemImage(item.imagePublicId)
      item.imageUrl = ''
      item.imagePublicId = ''
      item.extractedColors = []
      item.imageAspectRatio = null
    }

    await item.save()

    // Re-evaluate pending matches with corrected details
    await cleanupPendingMatchesForItem(item._id)
    let matches = []
    try {
      matches = await findAndNotifyMatches(item)
    } catch (matchError) {
      console.error('Matching error after item update:', matchError.message)
    }
    const refreshed = await Item.findById(item._id)

    return res.status(200).json({
      item: refreshed,
      matchesFound: matches.length,
    })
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
      await Message.deleteMany({ match: { $in: matchIds } })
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
