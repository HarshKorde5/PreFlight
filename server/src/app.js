import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import healthRoutes from './routes/health.js'
import projectRoutes from './routes/projects.js'
import { notFound, handleError } from './middleware/errors.js'

const app = express()

app.use('/api', healthRoutes)
app.use('/api/projects', express.json(), projectRoutes)
// Keep API errors in JSON, including unknown endpoints.
app.use('/api', notFound)

if (process.env.NODE_ENV === 'production') {
  const clientDir = fileURLToPath(new URL('../../client/dist/', import.meta.url))
  const index = fileURLToPath(new URL('../../client/dist/index.html', import.meta.url))
  if (!existsSync(index)) {
    throw new Error('Missing client/dist/index.html. Run npm --prefix client run build from the repository root.')
  }
  app.use(express.static(clientDir))
  // Direct visits and refreshes under /projects need the React Router entry point.
  app.get(['/projects', '/projects/*path'], (_req, res) => res.sendFile(index))
}

app.use(notFound)
app.use(handleError)

export default app
