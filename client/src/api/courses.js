import request from './request.js'

export function listCourses(signal) {
  return request('/api/courses', { signal })
}

export function getCourse(id, signal) {
  return request(`/api/courses/${encodeURIComponent(id)}`, { signal })
}