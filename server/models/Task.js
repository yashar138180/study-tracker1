import mongoose from 'mongoose'
import toJSON from './toJSON.js'

export const taskStatuses = ['todo', 'doing', 'done']

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: taskStatuses,
      default: 'todo',
    },
    dueDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: toJSON },
  },
)

export default mongoose.model('Task', taskSchema)
