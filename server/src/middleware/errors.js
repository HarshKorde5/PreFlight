export function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' })
}

// Express recognises error middleware by its four parameters.
export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Send a valid JSON object.' })
  }
  if (error instanceof URIError && error.status === 400) {
    return res.status(400).json({ message: 'Invalid URL encoding.' })
  }
  if (error.type === 'entity.too.large' || error.status === 415) {
    return res.status(400).json({ message: 'Send a supported JSON body up to 100 KB.' })
  }
  console.error('Request failed:', error.name)
  res.status(500).json({ message: 'Unexpected server error.' })
}
