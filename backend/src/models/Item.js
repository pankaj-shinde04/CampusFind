import mongoose from 'mongoose'

export const ITEM_CATEGORIES = [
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

export const LOST_STATUSES = [
  'Lost',
  'Possible Match Found',
  'Match Accepted',
  'Recovered',
  'Closed',
]

export const FOUND_STATUSES = [
  'Found',
  'Possible Owner Found',
  'Match Accepted',
  'Returned',
  'Closed',
]

const itemSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reportType: {
      type: String,
      enum: ['lost', 'found'],
      required: true,
      index: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [100, 'Item name must be at most 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ITEM_CATEGORIES,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters'],
    },
    color: {
      type: String,
      trim: true,
      default: '',
      maxlength: [50, 'Color must be at most 50 characters'],
    },
    brand: {
      type: String,
      trim: true,
      default: '',
      maxlength: [60, 'Brand must be at most 60 characters'],
    },
    visibleCharacteristics: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Visible characteristics must be at most 400 characters'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [150, 'Location must be at most 150 characters'],
    },
    itemDate: {
      type: Date,
      required: [true, 'Date is required'],
    },
    approximateTime: {
      type: String,
      trim: true,
      default: '',
      maxlength: [50, 'Approximate time must be at most 50 characters'],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    imagePublicId: {
      type: String,
      default: '',
    },
    extractedColors: {
      type: [String],
      default: [],
    },
    imageAspectRatio: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      default: function () {
        return this.reportType === 'found' ? 'Found' : 'Lost'
      },
    },
  },
  {
    timestamps: true,
  },
)

itemSchema.index({ reportType: 1, status: 1, category: 1 })

const Item = mongoose.model('Item', itemSchema)

export default Item
