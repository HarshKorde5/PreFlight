import mongoose from 'mongoose'

// Each test file runs in its own Node process. Prefix collections before importing
// the models, so concurrent suites and reconnects can use one restricted test DB.
const prefix = `run_${new mongoose.Types.ObjectId()}_`
const pluralize = mongoose.pluralize()
mongoose.pluralize(name => prefix + pluralize(name))
export const { default: app } = await import('../src/app.js')

export function testCollection(name) {
  return mongoose.connection.db.collection(prefix + name)
}

export async function connectTestDatabase({ pingOnly = false } = {}) {
  const uri = process.env.MONGODB_TEST_URI?.trim()
  if (!uri || uri.includes('<') || !/^mongodb(?:\+srv)?:\/\/[^/]+\/preflight_test(?:\?|$)/.test(uri)) {
    throw new Error('Set MONGODB_TEST_URI in server/.env with the /preflight_test database path.')
  }
  try {
    await mongoose.connect(uri, {
      dbName: 'preflight_test',
      serverSelectionTimeoutMS: 15000,
      autoCreate: !pingOnly,
      autoIndex: !pingOnly,
    })
  } catch {
    throw new Error('Test database connection failed. Check MONGODB_TEST_URI, permissions and network access.')
  }
}

export async function closeTestDatabase() {
  try {
    const db = mongoose.connection.db
    if (db?.databaseName !== 'preflight_test') return
    for (const model of Object.values(mongoose.models)) {
      const name = model.collection.name
      if (name.startsWith(prefix)) await db.dropCollection(name)
    }
  } finally {
    await mongoose.disconnect()
  }
}
