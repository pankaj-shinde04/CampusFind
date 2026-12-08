import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { createItemReport, updateItemReport } from '../services/itemService'
import Navbar from './Navbar'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

const CATEGORIES = [
  'ID Card',
  'Wallet',
  'Watch',
  'Books & Notes',
  'Calculator',
  'Earphones / Audio',
  'Mobile Phone',
  'Keys',
  'Bag',
  'Other',
]

function formatDateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export default function ItemReportForm({ mode, initialItem = null }) {
  const isEditing = Boolean(initialItem)
  const effectiveMode = initialItem?.reportType || mode
  const isFound = effectiveMode === 'found'
  const navigate = useNavigate()
  const { token } = useAuth()

  const [form, setForm] = useState(() => ({
    itemName: initialItem?.itemName || '',
    category: initialItem?.category || '',
    color: initialItem?.color || '',
    brand: initialItem?.brand || '',
    visibleCharacteristics: initialItem?.visibleCharacteristics || '',
    description: initialItem?.description || '',
    location: initialItem?.location || '',
    itemDate: formatDateInput(initialItem?.itemDate),
    approximateTime: initialItem?.approximateTime || '',
  }))
  const [imageFile, setImageFile] = useState(null)
  const [objectUrl, setObjectUrl] = useState('')
  const [removeExistingImage, setRemoveExistingImage] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [objectUrl])

  const previewUrl =
    objectUrl || (!removeExistingImage && initialItem?.imageUrl ? initialItem.imageUrl : '')

  function updateField(field) {
    return (event) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }))
    }
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null
    if (!file) {
      setImageFile(null)
      setObjectUrl('')
      return
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError('Only JPG, PNG, WEBP, or GIF images are allowed.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image size must be 5 MB or less.')
      event.target.value = ''
      return
    }

    setError('')
    setImageFile(file)
    setObjectUrl(URL.createObjectURL(file))
    setRemoveExistingImage(false)
  }

  function clearImage() {
    setImageFile(null)
    setObjectUrl('')
    if (initialItem?.imageUrl) {
      setRemoveExistingImage(true)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (
      !form.itemName.trim() ||
      !form.category ||
      !form.description.trim() ||
      !form.location.trim() ||
      !form.itemDate
    ) {
      setError('Please fill in item name, category, description, location, and date.')
      return
    }

    const hasPhoto = Boolean(imageFile || (!removeExistingImage && initialItem?.imageUrl))
    if (isFound && !hasPhoto) {
      setError('Please upload a photo of the found item.')
      return
    }

    const payload = new FormData()
    payload.append('itemName', form.itemName.trim())
    payload.append('category', form.category)
    payload.append('description', form.description.trim())
    payload.append('color', form.color.trim())
    payload.append('location', form.location.trim())
    payload.append('itemDate', form.itemDate)
    payload.append('approximateTime', form.approximateTime.trim())

    if (isFound) {
      payload.append('visibleCharacteristics', form.visibleCharacteristics.trim())
    } else {
      payload.append('brand', form.brand.trim())
    }

    if (imageFile) {
      payload.append('image', imageFile)
    } else if (isEditing && removeExistingImage) {
      payload.append('removeImage', 'true')
    }

    setSubmitting(true)
    try {
      if (isEditing) {
        await updateItemReport(initialItem._id, payload, token)
      } else {
        await createItemReport(effectiveMode, payload, token)
      }
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      <Navbar />

      <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 sm:px-10">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="text-base font-medium text-blue-900 hover:underline"
          >
            &larr; Back to Dashboard
          </Link>
          <span
            className={`rounded px-3 py-1 text-xs font-semibold ${
              isFound
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {isFound ? 'Photo Required' : 'Photo Optional'}
          </span>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-7 sm:p-9">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            {isEditing
              ? isFound
                ? 'Edit Found Item'
                : 'Edit Lost Item'
              : isFound
                ? 'Report Found Item'
                : 'Report Lost Item'}
          </h1>
          <p className="mt-2 text-base text-gray-600">
            {isEditing
              ? 'Update your report details. Matches will refresh automatically.'
              : isFound
                ? 'Add a clear photo and details so the owner can find it.'
                : 'Describe what you lost. You can submit without a photo.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="item-name" className="block text-base font-medium text-gray-800">
                  Item Name *
                </label>
                <input
                  id="item-name"
                  type="text"
                  value={form.itemName}
                  onChange={updateField('itemName')}
                  placeholder="e.g. Black Wristwatch"
                  className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="item-category"
                  className="block text-base font-medium text-gray-800"
                >
                  Category *
                </label>
                <select
                  id="item-category"
                  value={form.category}
                  onChange={updateField('category')}
                  className="mt-1.5 w-full rounded-md border border-gray-300 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-blue-900 focus:outline-none"
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="item-color" className="block text-base font-medium text-gray-800">
                  Color (Optional)
                </label>
                <input
                  id="item-color"
                  type="text"
                  value={form.color}
                  onChange={updateField('color')}
                  placeholder="e.g. Black"
                  className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
                />
              </div>

              {isFound ? (
                <div>
                  <label
                    htmlFor="item-characteristics"
                    className="block text-base font-medium text-gray-800"
                  >
                    Visible Marks (Optional)
                  </label>
                  <input
                    id="item-characteristics"
                    type="text"
                    value={form.visibleCharacteristics}
                    onChange={updateField('visibleCharacteristics')}
                    placeholder="e.g. Round dial, small scratch"
                    className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="item-brand" className="block text-base font-medium text-gray-800">
                    Brand (Optional)
                  </label>
                  <input
                    id="item-brand"
                    type="text"
                    value={form.brand}
                    onChange={updateField('brand')}
                    placeholder="e.g. Casio"
                    className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="item-description"
                className="block text-base font-medium text-gray-800"
              >
                Description *
              </label>
              <textarea
                id="item-description"
                rows={3}
                value={form.description}
                onChange={updateField('description')}
                placeholder={
                  isFound
                    ? 'Describe the item and where it was lying.'
                    : 'Describe key details like strap, cover, stickers, or engravings.'
                }
                className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="item-location" className="block text-base font-medium text-gray-800">
                {isFound ? 'Found Location *' : 'Lost Location *'}
              </label>
              <input
                id="item-location"
                type="text"
                value={form.location}
                onChange={updateField('location')}
                placeholder="e.g. College Library, 2nd Floor"
                className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="item-date" className="block text-base font-medium text-gray-800">
                  {isFound ? 'Found Date *' : 'Lost Date *'}
                </label>
                <input
                  id="item-date"
                  type="date"
                  value={form.itemDate}
                  onChange={updateField('itemDate')}
                  className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 focus:border-blue-900 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="item-time" className="block text-base font-medium text-gray-800">
                  Approximate Time (Optional)
                </label>
                <input
                  id="item-time"
                  type="text"
                  value={form.approximateTime}
                  onChange={updateField('approximateTime')}
                  placeholder="e.g. Around 2:30 PM"
                  className="mt-1.5 w-full rounded-md border border-gray-300 px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-blue-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="item-photo" className="block text-base font-medium text-gray-800">
                {isFound ? 'Item Photo *' : 'Item Photo (Optional)'}
              </label>
              <input
                id="item-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="mt-1.5 block w-full rounded-md border border-gray-300 bg-white px-3.5 py-2 text-base text-gray-700 file:mr-4 file:rounded-md file:border-0 file:bg-blue-50 file:px-3.5 file:py-1.5 file:text-sm file:font-semibold file:text-blue-900 hover:file:bg-blue-100"
              />

              {previewUrl && (
                <div className="mt-3 flex items-start gap-4">
                  <img
                    src={previewUrl}
                    alt="Selected item preview"
                    className="h-32 w-32 rounded-md border border-gray-200 bg-white object-contain p-1"
                  />
                  {(!isFound || imageFile) && (
                    <button
                      type="button"
                      onClick={clearImage}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-blue-900 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : isFound
                      ? 'Submit Found Report'
                      : 'Submit Lost Report'}
              </button>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center rounded-md border border-gray-300 px-6 py-3 text-base font-medium text-gray-800 hover:bg-gray-50"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}
