import mongoose from 'mongoose'
import toJSON from './toJSON.js'

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: toJSON },
  },
)

export default mongoose.model('Course', courseSchema)