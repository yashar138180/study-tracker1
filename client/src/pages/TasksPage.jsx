import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listCourses } from '../api/courses.js'
import { deleteTask, listTasks, updateTask } from '../api/tasks.js'
import TaskForm from '../components/TaskForm.jsx'
import CourseManager from '../components/CourseManager.jsx'

const limit = 2

export default function TasksPage() {
  const [courses, setCourses] = useState([])
  const [courseError, setCourseError] = useState('')
  const [query, setQuery] = useState({ status: '', course: '', page: 1 })
  const [result, setResult] = useState(null)
  const [taskError, setTaskError] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [editingTask, setEditingTask] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    listCourses(controller.signal)
      .then(setCourses)
      .catch((error) => {
        if (error.name !== 'AbortError') setCourseError(error.message)
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    listTasks({ ...query, limit }, controller.signal)
      .then(setResult)
      .catch((error) => {
        if (error.name !== 'AbortError') setTaskError(error.message)
      })

    return () => controller.abort()
  }, [query])

  function changeQuery(changes) {
    setResult(null)
    setTaskError('')
    setQuery((current) => ({ ...current, ...changes }))
  }

  async function runTaskAction(action) {
    setSaving(true)
    setActionError('')

    try {
      await action()
      changeQuery({ page: 1 })
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSaving(false)
    }
  }

  function handleTaskEdit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)

    runTaskAction(async () => {
      await updateTask(editingTask.id, {
        title: data.get('title'),
        dueDate: data.get('dueDate') || null,
      })
      setEditingTask(null)
    })
  }

  const lastPage = Math.max(1, Math.ceil((result?.total ?? 0) / limit))

  return (
    <main>
      <h1>Study Tracker</h1>
      <CourseManager
        courses={courses}
        onSaved={(course) => {
          setCourses((current) => current.some(({ id }) => id === course.id)
            ? current.map((item) => item.id === course.id ? course : item)
            : [...current, course])
          changeQuery({})
        }}
        onDeleted={(id) => {
          setCourses((current) => current.filter((course) => course.id !== id))
          if (query.course === id) changeQuery({ course: '', page: 1 })
        }}
      />
      <h2>Tasks</h2>

      <TaskForm
        courses={courses}
        onCreated={() => changeQuery({ status: '', course: '', page: 1 })}
      />

      {editingTask && (
        <form key={editingTask.id} onSubmit={handleTaskEdit}>
          <h3>Edit task</h3>
          <label>
            Task title <input name="title" defaultValue={editingTask.title} required maxLength={120} />
          </label>
          {' '}
          <label>
            Due date <input name="dueDate" type="date" defaultValue={editingTask.dueDate?.slice(0, 10)} />
          </label>
          {' '}
          <button disabled={saving}>Save task</button>
          {' '}
          <button type="button" disabled={saving} onClick={() => setEditingTask(null)}>Cancel</button>
        </form>
      )}

      <label>
        Status{' '}
        <select
          value={query.status}
          onChange={(event) => changeQuery({ status: event.target.value, page: 1 })}
        >
          <option value="">All statuses</option>
          <option value="todo">Todo</option>
          <option value="doing">Doing</option>
          <option value="done">Done</option>
        </select>
      </label>

      {' '}
      <label>
        Course{' '}
        <select
          value={query.course}
          onChange={(event) => changeQuery({ course: event.target.value, page: 1 })}
        >
          <option value="">All courses</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
      </label>

      {courseError && <p role="alert">{courseError}</p>}
      {taskError && <p role="alert">{taskError}</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {!taskError && !result && <p>Loading tasks…</p>}
      {result?.items.length === 0 && <p>No matching tasks.</p>}

      {result?.items.length > 0 && (
        <ul>
          {result.items.map((task) => (
            <li key={task.id}>
              {task.title}
              {task.dueDate && <time dateTime={task.dueDate.slice(0, 10)}>{' · Due '}{task.dueDate.slice(0, 10)}</time>}
              {task.course && (
                <>
                  {' · '}
                  <Link to={`/courses/${task.course.id}`}>{task.course.name}</Link>
                </>
              )}
              {' · '}
              <select
                aria-label={`Status for ${task.title}`}
                value={task.status}
                disabled={saving}
                onChange={(event) => {
                  const status = event.target.value
                  runTaskAction(() => updateTask(task.id, { status }))
                }}
              >
                <option value="todo">Todo</option>
                <option value="doing">Doing</option>
                <option value="done">Done</option>
              </select>
              {' '}
              <button type="button" disabled={saving} onClick={() => setEditingTask(task)}>Edit task</button>
              {' '}
              <button
                type="button"
                disabled={saving}
                onClick={() => runTaskAction(async () => {
                  await deleteTask(task.id)
                  if (editingTask?.id === task.id) setEditingTask(null)
                })}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      {result && (
        <nav aria-label="Task pages">
          <button
            type="button"
            disabled={query.page <= 1}
            onClick={() => changeQuery({ page: query.page - 1 })}
          >
            Previous
          </button>
          {' '}Page {query.page} of {lastPage}{' '}
          <button
            type="button"
            disabled={query.page >= lastPage}
            onClick={() => changeQuery({ page: query.page + 1 })}
          >
            Next
          </button>
        </nav>
      )}
    </main>
  )
}
