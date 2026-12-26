export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' })
}

// Express recognises error middleware by its four parameters.
export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)
  console.error('Request failed:', error.name)
  res.status(500).json({ message: 'Unexpected server error.' })
}
