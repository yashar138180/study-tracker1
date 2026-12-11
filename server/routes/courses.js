import { Router } from 'express'
import Course from '../models/Course.js'
import Task from '../models/Task.js'
import { runCourseWrite } from './courseWrites.js'
import HttpError from '../middleware/HttpError.js'

const router = Router()

router.get('/', async (req, res) => {
  const courses = await Course.find()
  res.json(courses)
})

router.post('/', async (req, res) => {
  const { name, code } = req.body ?? {}
  const course = await Course.create({ name, code })

  res.status(201).json(course)
})
router.get('/:id', async (req, res) => {
  const course = await Course.findById(req.params.id)

  if (!course) {
    throw new HttpError(404, 'Course not found')
  }

  res.json(course)
})

router.patch('/:id', async (req, res) => {
  const { name, code } = req.body ?? {}
  const changes = {}

  if (name !== undefined) changes.name = name
  if (code !== undefined) changes.code = code

  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, 'Provide a name or code to update')
  }

  const course = await Course.findByIdAndUpdate(
    req.params.id,
    { $set: changes },
    { runValidators: true, returnDocument: 'after' },
  )

  if (!course) {
    throw new HttpError(404, 'Course not found')
  }

  res.json(course)
})

router.delete('/:id', async (req, res) => {
  await runCourseWrite(async () => {
    const course = await Course.findById(req.params.id)

    if (!course) {
      throw new HttpError(404, 'Course not found')
    }

    if (await Task.exists({ course: course._id })) {
      throw new HttpError(409, 'Cannot delete a course that still has tasks')
    }

    await course.deleteOne()
  })

  res.status(204).end()
})

export default router