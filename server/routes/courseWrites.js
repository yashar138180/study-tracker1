let pendingWrite = Promise.resolve()

export function runCourseWrite(operation) {
  const result = pendingWrite.then(operation)
  pendingWrite = result.catch(() => {})
  return result
}