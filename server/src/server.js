import mongoose from 'mongoose'
import app from './app.js'

const uri = process.env.MONGODB_URI?.trim()
const port = Number(process.env.PORT ?? 5000)

if (!uri || uri.includes('<')) {
  console.error('Set MONGODB_URI in server/.env using the Atlas Drivers connection string.')
  process.exit(1)
}

if (/^mongodb\+srv:\/\//i.test(uri) && !/^mongodb\+srv:\/\/[^/]+\/preflight(?:\?|$)/i.test(uri)) {
  console.error('Use /preflight before the query string in the Atlas URI in server/.env.')
  process.exit(1)
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer between 1 and 65535.')
  process.exit(1)
}

// Keep the HTTP port closed until the first database connection succeeds.
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 })
  console.log('MongoDB connected')
} catch {
  console.error('Cannot connect to MongoDB. Check MONGODB_URI, Atlas credentials, IP access list and network connectivity.')
  process.exit(1)
}

app.listen(port, '127.0.0.1', (error) => {
  if (error) {
    console.error(`Cannot listen on port ${port}. Check PORT in server/.env.`)
    process.exit(1)
  }
  console.log(`PreFlight API listening at http://127.0.0.1:${port}`)
})
