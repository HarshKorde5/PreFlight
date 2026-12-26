import express from 'express'
import healthRoutes from './routes/health.js'
import { notFound, handleError } from './middleware/errors.js'

const app = express()

app.use('/api', healthRoutes)
app.use(notFound)
app.use(handleError)

export default app
