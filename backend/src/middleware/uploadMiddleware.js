import multer from 'multer'

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      const error = new Error('Only JPG, PNG, WEBP, or GIF images are allowed.')
      error.statusCode = 400
      return cb(error)
    }
    return cb(null, true)
  },
})

export const uploadSingleImage = upload.single('image')
