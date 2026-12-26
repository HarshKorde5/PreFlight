export function projectRequest(method, id, fields) {
  const path = id ? `/api/projects/${encodeURIComponent(id)}` : '/api/projects'
  return request(method, path, fields, 'Project')
}

export function componentRequest(method, projectId, componentId, fields) {
  const list = `/api/projects/${encodeURIComponent(projectId)}/components`
  const path = componentId ? `${list}/${encodeURIComponent(componentId)}` : list
  return request(method, path, fields, 'Component')
}

export function incidentRequest(method, projectId, incidentId, fields) {
  const list = `/api/projects/${encodeURIComponent(projectId)}/incidents`
  const path = incidentId ? `${list}/${encodeURIComponent(incidentId)}` : list
  return request(method, path, fields, 'Incident')
}

export function releaseRequest(method, projectId, releaseId, fields, itemId) {
  let path = `/api/projects/${encodeURIComponent(projectId)}/releases`
  if (releaseId) path += '/' + encodeURIComponent(releaseId)
  if (method === 'PATCH') path += itemId ? '/checklist/' + encodeURIComponent(itemId) : '/status'
  return request(method, path, fields, 'Release')
}

async function request(method, path, fields, resource) {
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
    throw new Error(`Could not reach the ${resource.toLowerCase()}s API. Check system health and try again.`)
  }
  if (!response.ok) throw new Error(data.message || `${resource} request failed.`)
  return data
}
