export default async function request(path, { method = 'GET', body, signal } = {}) {
  const options = { method, signal }

  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  const response = await fetch(path, options)

  if (response.status === 204) return

  const contentType = response.headers.get('content-type') ?? ''
  const data = contentType.includes('application/json')
    ? await response.json()
    : null

  if (!response.ok) {
    throw new Error(data?.error?.message ?? `Request failed (${response.status})`)
  }

  if (data === null) {
    throw new Error('Expected a JSON response from the API')
  }

  return data
}