import config from './config.js'

const api = `http://127.0.0.1:${config.port}/api`
const samples = [
  {
    name: 'Web Programming',
    code: 'WEB101',
    tasks: [
      { title: 'Review routers', status: 'todo' },
      { title: 'Practice pagination', status: 'doing' },
      { title: 'Review Express middleware', status: 'done' },
    ],
  },
  {
    name: 'Database Systems',
    code: 'DB101',
    tasks: [{ title: 'Read about indexes', status: 'todo' }],
  },
]

async function request(path, body) {
  const options = body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
  const response = await fetch(api + path, options)
  const data = await response.json()
  if (!response.ok) throw new Error(data.error.message)
  return data
}

async function existingTitles(course) {
  const titles = new Set()
  let page = 1
  let result
  do {
    result = await request(`/tasks?course=${course}&page=${page}&limit=50`)
    for (const task of result.items) titles.add(task.title)
    page += 1
  } while (result.page * result.limit < result.total)
  return titles
}

try {
  const courses = await request('/courses')
  let added = 0

  for (const { name, code, tasks } of samples) {
    const course = courses.find((item) => item.code === code) ?? await request('/courses', { name, code })
    const titles = await existingTitles(course.id)
    for (const task of tasks) {
      if (!titles.has(task.title)) {
        await request('/tasks', { ...task, course: course.id })
        added += 1
      }
    }
  }

  console.log(`Seed complete. Tasks added: ${added}`)
} catch (error) {
  console.error('Seed failed:', error.message)
  process.exitCode = 1
}
