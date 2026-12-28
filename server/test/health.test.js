import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, afterEach, before, test } from 'node:test'
import mongoose from 'mongoose'
import app from '../src/app.js'

let server
let baseUrl

before(async () => {
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

afterEach(() => mongoose.disconnect())
after(() => server.close())

test('health reports 503 when the database is disconnected', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { message: 'MongoDB is unavailable.' })
})

test('health reports 200 after a real MongoDB ping', async () => {
  assert.ok(process.env.MONGODB_URI, 'Copy .env.example to .env and start MongoDB.')
  // A ping needs no collections. Keep model initialization from creating a database.
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: `preflight_health_test_${new mongoose.Types.ObjectId()}`,
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 3000,
  })
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { status: 'ok', database: 'connected' })
})

test('unknown API routes return a JSON message', async () => {
  const response = await fetch(`${baseUrl}/api/unknown`)
  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { message: 'Route not found.' })
})
