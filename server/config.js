const { MONGODB_URI, PORT = '3000', NODE_ENV = 'development' } = process.env

if (!MONGODB_URI?.trim()) {
  console.error('Missing required environment variable: MONGODB_URI')
  process.exit(1)
}

const port = Number(PORT)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer between 1 and 65535')
  process.exit(1)
}

export default Object.freeze({
  mongodbUri: MONGODB_URI.trim(),
  port,
  nodeEnv: NODE_ENV,
})