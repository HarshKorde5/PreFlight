import express from 'express'
import healthRoutes from './routes/health.js'
import projectRoutes from './routes/projects.js'
import { notFound, handleError } from './middleware/errors.js'

const app = express()

app.use('/api', healthRoutes)
app.use('/api/projects', express.json(), projectRoutes)
app.use(notFound)
app.use(handleError)

export default app
