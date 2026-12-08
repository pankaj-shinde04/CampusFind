import mongoose from 'mongoose'

const matchSchema = new mongoose.Schema(
  {
    lostItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    lostUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    foundUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    similarityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchType: {
      type: String,
      enum: ['image-to-image', 'image-to-text'],
      required: true,
    },
    matchReasons: {
      type: [String],
      default: [],
    },
    lostUserDecision: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    foundUserDecision: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending',
      index: true,
    },
    handover: {
      qrVerified: {
        type: Boolean,
        default: false,
      },
      qrVerifiedAt: {
        type: Date,
        default: null,
      },
      scannedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      activeQrHash: {
        type: String,
        default: '',
        select: false,
      },
      qrExpiresAt: {
        type: Date,
        default: null,
      },
      lostConfirmed: {
        type: Boolean,
        default: false,
      },
      foundConfirmed: {
        type: Boolean,
        default: false,
      },
      completedAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  },
)

matchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true })

const Match = mongoose.model('Match', matchSchema)

export default Match
