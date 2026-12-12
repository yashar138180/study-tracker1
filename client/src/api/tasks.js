import request from './request.js'

export function listTasks({ status, course, page = 1, limit = 10 } = {}, signal) {
  const query = new URLSearchParams({ page, limit })

  if (status) query.set('status', status)
  if (course) query.set('course', course)

  return request(`/api/tasks?${query}`, { signal })
}

export function createTask(body) {
  return request('/api/tasks', { method: 'POST', body })
}export function updateTaskStatus(id, status) {
  return request(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status },
  })
}

export function deleteTask(id) {
  return request(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}