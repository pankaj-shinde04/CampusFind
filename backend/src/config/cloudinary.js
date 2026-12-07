import { v2 as cloudinary } from 'cloudinary'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

const COLOR_PALETTE = [
  { name: 'black', rgb: [20, 20, 20] },
  { name: 'white', rgb: [240, 240, 240] },
  { name: 'gray', rgb: [130, 130, 130] },
  { name: 'silver', rgb: [192, 192, 192] },
  { name: 'red', rgb: [200, 40, 40] },
  { name: 'blue', rgb: [40, 90, 200] },
  { name: 'green', rgb: [40, 150, 70] },
  { name: 'yellow', rgb: [230, 200, 40] },
  { name: 'orange', rgb: [230, 120, 30] },
  { name: 'brown', rgb: [120, 75, 45] },
  { name: 'pink', rgb: [220, 110, 160] },
  { name: 'purple', rgb: [130, 60, 170] },
]

function hexToColorName(hex) {
  if (typeof hex !== 'string') return null
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return null
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null

  let bestName = null
  let bestDist = Infinity
  for (const entry of COLOR_PALETTE) {
    const dr = r - entry.rgb[0]
    const dg = g - entry.rgb[1]
    const db = b - entry.rgb[2]
    const dist = dr * dr + dg * dg + db * db
    if (dist < bestDist) {
      bestDist = dist
      bestName = entry.name
    }
  }
  return bestName
}

function extractColorNames(colorsArray) {
  if (!Array.isArray(colorsArray)) return []
  const names = new Set()
  for (const pair of colorsArray.slice(0, 4)) {
    const hex = Array.isArray(pair) ? pair[0] : null
    const name = hexToColorName(hex)
    if (name) names.add(name)
  }
  return [...names]
}

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim(),
  )
}

function uploadBufferToCloudinary(buffer) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
  })

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'campusfind/items', resource_type: 'image', colors: true },
      (error, result) => {
        if (error) {
          const message =
            error?.error?.message || error?.message || 'Cloudinary upload failed.'
          const err = new Error(`Image upload failed: ${message}`)
          err.statusCode = error?.http_code || 502
          return reject(err)
        }
        const imageAspectRatio =
          result.width && result.height
            ? Number((result.width / result.height).toFixed(2))
            : null

        return resolve({
          imageUrl: result.secure_url,
          imagePublicId: result.public_id,
          extractedColors: extractColorNames(result.colors),
          imageAspectRatio,
        })
      },
    )
    stream.end(buffer)
  })
}

async function saveBufferLocally(file, req) {
  const uploadsDir = path.resolve(process.cwd(), 'uploads')
  await fs.mkdir(uploadsDir, { recursive: true })

  const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg'
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`
  await fs.writeFile(path.join(uploadsDir, filename), file.buffer)

  return {
    imageUrl: `${req.protocol}://${req.get('host')}/uploads/${filename}`,
    imagePublicId: '',
    extractedColors: [],
    imageAspectRatio: null,
  }
}

/**
 * Uploads an item image to Cloudinary when credentials exist, or stores locally under /uploads.
 */
export async function uploadItemImage(file, req) {
  if (!file) {
    return {
      imageUrl: '',
      imagePublicId: '',
      extractedColors: [],
      imageAspectRatio: null,
    }
  }

  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(file.buffer)
  }

  return saveBufferLocally(file, req)
}

/**
 * Removes an uploaded image from Cloudinary if it has a publicId.
 */
export async function deleteItemImage(imagePublicId) {
  if (!imagePublicId || !isCloudinaryConfigured()) return

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
  })

  await cloudinary.uploader.destroy(imagePublicId).catch(() => {})
}
