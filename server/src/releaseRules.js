const standardChecks = [
  'Run relevant tests',
  'Verify environment configuration',
  'Confirm rollback plan',
]

export function calculateRisk(criticality, incidents) {
  const unresolved = incidents.filter(item => item.status === 'Open' || item.status === 'Investigating')
  if (criticality === 'High' || unresolved.some(item => item.severity === 'High')) return 'High'
  if (criticality === 'Medium' || unresolved.length) return 'Medium'
  return 'Low'
}

export function buildChecklist(incidents) {
  const preventionChecks = incidents
    .filter(item => item.status === 'Resolved')
    .map(item => item.preventionCheck)

  const seen = new Set()
  const checklist = []
  for (const text of [...standardChecks, ...preventionChecks]) {
    const description = text.trim().replace(/\s+/g, ' ')
    const key = description.toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    checklist.push({ description, completed: false })
  }
  return checklist
}
