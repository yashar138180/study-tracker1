import request from './request.js'

export function listCourses(signal) {
  return request('/api/courses', { signal })
}

export function getCourse(id, signal) {
  return request(`/api/courses/${encodeURIComponent(id)}`, { signal })
}

export function createCourse(body) {
  return request('/api/courses', { method: 'POST', body })
}

export function updateCourse(id, body) {
  return request(`/api/courses/${encodeURIComponent(id)}`, { method: 'PATCH', body })
}

export function deleteCourse(id) {
  return request(`/api/courses/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
