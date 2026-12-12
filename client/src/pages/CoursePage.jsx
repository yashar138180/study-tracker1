import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCourse } from '../api/courses.js'
import { listTasks } from '../api/tasks.js'

export default function CoursePage() {
  const { id } = useParams()
  const [page, setPage] = useState(1)
  const [response, setResponse] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([
      getCourse(id, controller.signal),
      listTasks({ course: id, page }, controller.signal),
    ])
      .then(([course, tasks]) => setResponse({ id, page, course, tasks }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setResponse({ id, page, error: error.message })
        }
      })

    return () => controller.abort()
  }, [id, page])

  const current = response?.id === id && response.page === page ? response : null

  return (
    <main>
      <Link to="/">Back to all tasks</Link>

      {!current && <p>Loading course…</p>}
      {current?.error && <p role="alert">{current.error}</p>}

      {current?.course && (
        <>
          <h1>{current.course.name}</h1>
          <p>{current.course.code}</p>

          {current.tasks.items.length === 0 && <p>No tasks for this course.</p>}
          <ul>
            {current.tasks.items.map((task) => (
              <li key={task.id}>{task.title} · {task.status}</li>
            ))}
          </ul>

          <nav aria-label="Course task pages">
            <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            {' '}Page {page}{' '}
            <button
              type="button"
              disabled={page * current.tasks.limit >= current.tasks.total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </nav>
        </>
      )}
    </main>
  )
}