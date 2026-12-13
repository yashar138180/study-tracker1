import mongoose from 'mongoose'
import app from './app.js'
import config from './config.js'
import Course from './models/Course.js'

try {
  await mongoose.connect(config.mongodbUri)
  await Course.init()

  app.listen(config.port, '0.0.0.0', () => {
    console.log(`API listening on port ${config.port}`)
  })
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message)
  process.exit(1)
}
