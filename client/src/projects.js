export async function projectRequest(method, id, fields) {
  const path = id ? `/api/projects/${encodeURIComponent(id)}` : '/api/projects'
  let response
  let data
  try {
    response = await fetch(path, {
      method,
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
      headers: fields ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(fields),
    })
    if (response.status === 204) return
    data = await response.json()
  } catch {
    // An offline Express server can leave the Vite proxy with an empty response.
    throw new Error('Could not reach the projects API. Check system health and try again.')
  }
  if (!response.ok) throw new Error(data.message || 'Project request failed.')
  return data
}
