import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createCourse, deleteCourse, updateCourse } from '../api/courses.js'

export default function CourseManager({ courses, onSaved, onDeleted }) {
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const body = { name: data.get('name'), code: data.get('code') }

    run(async () => {
      const course = editing ? await updateCourse(editing.id, body) : await createCourse(body)
      onSaved(course)
      form.reset()
      setEditing(null)
    })
  }

  return (
    <section aria-labelledby="courses-heading">
      <h2 id="courses-heading">Courses</h2>
      <form key={editing?.id ?? 'new'} onSubmit={handleSubmit}>
        <label>
          Name <input name="name" defaultValue={editing?.name} required minLength={2} maxLength={80} />
        </label>
        {' '}
        <label>
          Code <input name="code" defaultValue={editing?.code} required />
        </label>
        {' '}
        <button disabled={busy}>{editing ? 'Save course' : 'Add course'}</button>
        {editing && <button type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>}
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {courses.map((course) => (
          <li key={course.id}>
            <Link to={`/courses/${course.id}`}>{course.name}</Link>
            {' '}({course.code}){' '}
            <button type="button" disabled={busy} onClick={() => setEditing(course)}>Edit course</button>
            {' '}
            <button type="button" disabled={busy} onClick={() => run(async () => {
              await deleteCourse(course.id)
              if (editing?.id === course.id) setEditing(null)
              onDeleted(course.id)
            })}>Delete course</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
