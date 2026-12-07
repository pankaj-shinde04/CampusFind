import { emitToUser } from '../config/socket.js'
import Item from '../models/Item.js'
import Match from '../models/Match.js'
import Notification from '../models/Notification.js'

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'near',
  'by',
  'my',
  'i',
  'lost',
  'found',
  'with',
  'and',
  'or',
  'of',
  'for',
  'to',
  'is',
  'was',
  'it',
  'around',
  'college',
  'campus',
  'item',
])

const SYNONYMS = {
  wristwatch: 'watch',
  watches: 'watch',
  timepiece: 'watch',
  earbuds: 'earphones',
  earbud: 'earphones',
  airpods: 'earphones',
  headphones: 'earphones',
  headphone: 'earphones',
  headset: 'earphones',
  earphone: 'earphones',
  smartphone: 'phone',
  cellphone: 'phone',
  mobile: 'phone',
  iphone: 'phone',
  android: 'phone',
  icard: 'id',
  idcard: 'id',
  identity: 'id',
  calc: 'calculator',
  scientific: 'calculator',
  textbook: 'book',
  notebook: 'book',
  books: 'book',
  backpack: 'bag',
  rucksack: 'bag',
  purse: 'wallet',
  cardholder: 'wallet',
  keychain: 'keys',
  key: 'keys',
  spectacles: 'glasses',
  specs: 'glasses',
  eyeglasses: 'glasses',
  grey: 'gray',
  golden: 'gold',
}

const KNOWN_COLORS = new Set([
  'black',
  'white',
  'gray',
  'silver',
  'red',
  'blue',
  'navy',
  'green',
  'yellow',
  'orange',
  'brown',
  'pink',
  'purple',
  'gold',
])

function tokenize(text) {
  if (!text) return []
  const rawTokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

  const result = []
  for (const token of rawTokens) {
    if (STOP_WORDS.has(token) || token.length < 2) continue
    result.push(SYNONYMS[token] || token)
  }
  return [...new Set(result)]
}

function tokenSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0
  const setB = new Set(tokensB)
  let shared = 0
  for (const token of tokensA) {
    if (setB.has(token)) shared += 1
  }
  if (shared === 0) return 0

  const overlapCoeff = shared / Math.min(tokensA.length, tokensB.length)
  const jaccard = shared / (tokensA.length + tokensB.length - shared)
  return overlapCoeff * 0.65 + jaccard * 0.35
}

function collectColors(item) {
  const colors = new Set()
  for (const color of item.extractedColors || []) {
    colors.add(color.toLowerCase())
  }
  const textTokens = tokenize(
    `${item.color || ''} ${item.itemName || ''} ${item.description || ''} ${item.visibleCharacteristics || ''}`,
  )
  for (const token of textTokens) {
    if (KNOWN_COLORS.has(token)) colors.add(token)
  }
  return [...colors]
}

function computeDateScore(lostDate, foundDate) {
  const lostMs = new Date(lostDate).setUTCHours(0, 0, 0, 0)
  const foundMs = new Date(foundDate).setUTCHours(0, 0, 0, 0)
  const diffDays = Math.round((foundMs - lostMs) / 86400000)

  if (diffDays >= 0 && diffDays <= 2) return 10
  if (diffDays >= -1 && diffDays < 0) return 6
  if (diffDays >= 3 && diffDays <= 7) return 7
  if (diffDays >= 8 && diffDays <= 14) return 4
  return 0
}

export function scoreItemPair(lostItem, foundItem) {
  const reasons = []

  // 1. Category (0 - 25 pts)
  const categoryMatched = lostItem.category === foundItem.category
  const categoryScore = categoryMatched ? 25 : 0
  if (categoryMatched) {
    reasons.push(`Same category: ${lostItem.category}`)
  }

  // 2. Name, Description & Characteristics (0 - 35 pts)
  const lostTokens = tokenize(
    `${lostItem.itemName} ${lostItem.description} ${lostItem.brand || ''} ${lostItem.visibleCharacteristics || ''}`,
  )
  const foundTokens = tokenize(
    `${foundItem.itemName} ${foundItem.description} ${foundItem.brand || ''} ${foundItem.visibleCharacteristics || ''} ${(foundItem.extractedColors || []).join(' ')}`,
  )
  const nameTokensA = tokenize(lostItem.itemName)
  const nameTokensB = tokenize(foundItem.itemName)

  const descSim = tokenSimilarity(lostTokens, foundTokens)
  const nameSim = tokenSimilarity(nameTokensA, nameTokensB)
  const textScore = Math.round(Math.min(35, descSim * 25 + nameSim * 10))
  if (textScore >= 12) {
    reasons.push('Matching item name & description details')
  }

  // 3. Color & Visual Palette / Aspect (0 - 15 pts)
  const lostColors = collectColors(lostItem)
  const foundColors = collectColors(foundItem)
  let colorScore = 0
  const sharedColors = lostColors.filter((c) => foundColors.includes(c))
  if (sharedColors.length > 0) {
    colorScore = 15
    const usedPhotoColors = (foundItem.extractedColors || []).some((c) =>
      sharedColors.includes(c),
    )
    reasons.push(
      usedPhotoColors
        ? `Photo color matches: ${sharedColors.join(', ')}`
        : `Matching color: ${sharedColors.join(', ')}`,
    )
  } else if (
    lostItem.imageAspectRatio &&
    foundItem.imageAspectRatio &&
    Math.abs(lostItem.imageAspectRatio - foundItem.imageAspectRatio) <= 0.25
  ) {
    colorScore = 6
  }

  // 4. Campus Location (0 - 15 pts)
  const locTokensA = tokenize(lostItem.location)
  const locTokensB = tokenize(foundItem.location)
  const locSim = tokenSimilarity(locTokensA, locTokensB)
  const locationScore = Math.round(locSim * 15)
  if (locationScore >= 8) {
    reasons.push('Similar campus location')
  }

  // 5. Date Proximity (0 - 10 pts)
  const dateScore = computeDateScore(lostItem.itemDate, foundItem.itemDate)
  if (dateScore >= 7) {
    reasons.push('Matching timeframe')
  }

  const similarityScore = Math.min(
    100,
    categoryScore + textScore + colorScore + locationScore + dateScore,
  )

  const qualifies =
    similarityScore >= 45 && (categoryMatched || textScore >= 14)

  const matchType =
    lostItem.imageUrl && foundItem.imageUrl ? 'image-to-image' : 'image-to-text'

  return {
    qualifies,
    similarityScore,
    matchType,
    matchReasons: reasons,
  }
}

/**
 * Finds opposite-type matches for a newly submitted item, saves Match & Notification records,
 * updates item statuses, and pushes real-time Socket.IO alerts to both students.
 */
export async function findAndNotifyMatches(newItem) {
  const oppositeType = newItem.reportType === 'lost' ? 'found' : 'lost'

  const candidates = await Item.find({
    reportType: oppositeType,
    reporter: { $ne: newItem.reporter },
    status: { $nin: ['Recovered', 'Returned', 'Closed'] },
  })

  const scoredCandidates = []
  for (const candidate of candidates) {
    const lostItem = newItem.reportType === 'lost' ? newItem : candidate
    const foundItem = newItem.reportType === 'found' ? newItem : candidate
    const evaluation = scoreItemPair(lostItem, foundItem)

    if (evaluation.qualifies) {
      scoredCandidates.push({
        lostItem,
        foundItem,
        ...evaluation,
      })
    }
  }

  scoredCandidates.sort((a, b) => b.similarityScore - a.similarityScore)
  const topCandidates = scoredCandidates.slice(0, 5)
  const createdMatches = []

  for (const entry of topCandidates) {
    const { lostItem, foundItem, similarityScore, matchType, matchReasons } = entry

    const existing = await Match.findOne({
      lostItem: lostItem._id,
      foundItem: foundItem._id,
    })
    if (existing) continue

    const match = await Match.create({
      lostItem: lostItem._id,
      foundItem: foundItem._id,
      lostUser: lostItem.reporter,
      foundUser: foundItem.reporter,
      similarityScore,
      matchType,
      matchReasons,
    })

    if (lostItem.status === 'Lost') {
      await Item.findByIdAndUpdate(lostItem._id, { status: 'Possible Match Found' })
    }
    if (foundItem.status === 'Found') {
      await Item.findByIdAndUpdate(foundItem._id, { status: 'Possible Owner Found' })
    }

    const [lostNotif, foundNotif] = await Notification.insertMany([
      {
        user: lostItem.reporter,
        match: match._id,
        item: lostItem._id,
        title: `Possible match found (${similarityScore}%)`,
        message: `Your lost "${lostItem.itemName}" may match a found item near ${foundItem.location}.`,
      },
      {
        user: foundItem.reporter,
        match: match._id,
        item: foundItem._id,
        title: `Possible owner found (${similarityScore}%)`,
        message: `Your found "${foundItem.itemName}" may belong to someone who lost an item near ${lostItem.location}.`,
      },
    ])

    emitToUser(lostItem.reporter, 'notification:new', { notification: lostNotif })
    emitToUser(foundItem.reporter, 'notification:new', { notification: foundNotif })
    emitToUser(lostItem.reporter, 'match:new', { matchId: match._id })
    emitToUser(foundItem.reporter, 'match:new', { matchId: match._id })

    createdMatches.push(match)
  }

  return createdMatches
}
