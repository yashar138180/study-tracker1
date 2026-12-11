import { Router } from 'express'
import { runCourseWrite } from './courseWrites.js'
import mongoose from 'mongoose'
import Course from '../models/Course.js'
import Task, { taskStatuses } from '../models/Task.js'
import HttpError from '../middleware/HttpError.js'

const router = Router()

function positiveInteger(value, field) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new HttpError(400, `${field} must be a positive integer`)
  }

  const number = Number(value)

  if (!Number.isSafeInteger(number) || number < 1) {
    throw new HttpError(400, `${field} must be a positive integer`)
  }

  return number
}

router.get('/', async (req, res) => {
  const { status, course } = req.query
  const page = positiveInteger(req.query.page ?? '1', 'page')
  const limit = positiveInteger(req.query.limit ?? '10', 'limit')
  const offset = (page - 1) * limit

  if (limit > 50) {
    throw new HttpError(400, 'limit must be at most 50')
  }

  if (!Number.isSafeInteger(offset)) {
    throw new HttpError(400, 'page is too large')
  }

  const filter = {}

  if (status !== undefined) {
    if (!taskStatuses.includes(status)) {
      throw new HttpError(400, 'Invalid status')
    }
    filter.status = status
  }

  if (course !== undefined) {
    if (!mongoose.isObjectIdOrHexString(course)) {
      throw new HttpError(400, 'Invalid course id')
    }
    filter.course = course
  }

  const [items, total] = await Promise.all([
    Task.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(offset)
      .limit(limit)
      .populate({ path: 'course', model: Course, select: 'name code' }),
    Task.countDocuments(filter),
  ])

  res.json({ items, page, limit, total })
})
router.get('/:id', async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate({ path: 'course', model: Course, select: 'name code' })

  if (!task) {
    throw new HttpError(404, 'Task not found')
  }

  res.json(task)
})

router.patch('/:id', async (req, res) => {
  const { title, status, dueDate } = req.body ?? {}
  const changes = {}

  if (title !== undefined) changes.title = title
  if (status !== undefined) changes.status = status
  if (dueDate !== undefined) changes.dueDate = dueDate

  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, 'Provide a title, status or due date to update')
  }

  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { $set: changes },
    { runValidators: true, returnDocument: 'after' },
  ).populate({ path: 'course', model: Course, select: 'name code' })

  if (!task) {
    throw new HttpError(404, 'Task not found')
  }

  res.json(task)
})

router.delete('/:id', async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id)

  if (!task) {
    throw new HttpError(404, 'Task not found')
  }

  res.status(204).end()
})
router.post('/', async (req, res) => {
  const { title, course, status, dueDate } = req.body ?? {}
  const task = new Task({ title, course, status, dueDate })

  await task.validate()

  await runCourseWrite(async () => {
    const existingCourse = await Course.exists({ _id: task.course })

    if (!existingCourse) {
      throw new HttpError(404, 'Course not found')
    }

    await task.save()
    await task.populate({ path: 'course', model: Course, select: 'name code' })
  })

  res.status(201).json(task)
})

export default router