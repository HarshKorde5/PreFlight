import mongoose from 'mongoose'

// The database can go offline after a successful startup.
async function canPingDatabase() {
  const db = mongoose.connection.db
  if (!db) return false

  try {
    await db.command({ ping: 1 }, { timeoutMS: 2500 })
    return true
  } catch {
    return false
  }
}

export async function getHealth(req, res) {
  res.set('Cache-Control', 'no-store')
  if (!(await canPingDatabase())) {
    return res.status(503).json({ message: 'MongoDB is unavailable.' })
  }

  res.json({ status: 'ok', database: 'connected' })
}
