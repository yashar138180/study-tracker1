import HttpError from './HttpError.js'

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  let status = 500
  let message = 'Internal server error'
  let details = []

  if (err instanceof HttpError) {
    status = err.status
    message = err.message
    details = err.details
  } else if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'Invalid JSON'
  } else {
    console.error(err)
  }

  res.status(status).json({ error: { status, message, details } })
}