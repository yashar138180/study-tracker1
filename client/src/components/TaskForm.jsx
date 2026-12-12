import { useState } from 'react'
import { createTask } from '../api/tasks.js'

export default function TaskForm({ courses, onCreated }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    const form = event.currentTarget
    const data = new FormData(form)

    setError('')
    setSubmitting(true)

    try {
      await createTask({
        title: data.get('title'),
        course: data.get('course'),
      })
      form.reset()
      onCreated()
    } catch (error) {
      setError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Add task</h3>

      <label>
        Title{' '}
        <input name="title" required maxLength={120} />
      </label>

      {' '}
      <label>
        Course{' '}
        <select name="course" defaultValue="" required>
          <option value="" disabled>Select a course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>{course.name}</option>
          ))}
        </select>
      </label>

      {' '}
      <button type="submit" disabled={submitting || courses.length === 0}>
        {submitting ? 'Adding…' : 'Add task'}
      </button>

      {error && <p role="alert">{error}</p>}
    </form>
  )
}