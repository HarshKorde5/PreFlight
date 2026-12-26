export async function checkHealth() {
  try {
    const response = await fetch('/api/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    })
    const body = await response.json()

    if (response.status === 503) return 'databaseError'
    if (response.ok && body.status === 'ok' && body.database === 'connected') {
      return 'healthy'
    }
  } catch {
    // A stopped API can also produce an empty or non-JSON Vite proxy response.
  }
  return 'apiError'
}
