import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema(
  {
    match: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Message cannot be empty'],
      trim: true,
      minlength: [1, 'Message cannot be empty'],
      maxlength: [1000, 'Message must be at most 1000 characters'],
    },
  },
  {
    timestamps: true,
  },
)

messageSchema.index({ match: 1, createdAt: 1 })

const Message = mongoose.model('Message', messageSchema)

export default Message
