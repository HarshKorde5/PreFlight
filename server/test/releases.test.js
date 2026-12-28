import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import app from '../src/app.js'

const dbName = `preflight_releases_test_${new mongoose.Types.ObjectId()}`
let server
let url

async function connectTestDatabase() {
  assert.ok(process.env.MONGODB_URI, 'Copy .env.example to .env and start MongoDB.')
  await mongoose.connect(process.env.MONGODB_URI, { dbName, serverSelectionTimeoutMS: 3000 })
  assert.equal(mongoose.connection.db.databaseName, dbName)
}

before(async () => {
  await connectTestDatabase()
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = `http://127.0.0.1:${server.address().port}/api/projects`
})

after(async () => {
  server?.close()
  try {
    // Only remove the temporary database allocated by this test process.
    if (mongoose.connection.db?.databaseName === dbName) await mongoose.connection.dropDatabase()
  } finally {
    await mongoose.disconnect()
  }
})

async function request(method, path, status, body) {
  const response = await fetch(url + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await response.text()
  assert.equal(response.status, status, `${method} ${path} returned ${response.status}: ${text}`)
  if (status === 204) return assert.equal(text, '')
  const data = JSON.parse(text)
  if (status >= 400) assert.ok(typeof data.message === 'string' && data.message.trim())
  return data
}

const details = { version: 'v1.0', changeSummary: 'Adjust retry limits' }
const component = { name: 'Gate API', type: 'Backend', criticality: 'Low' }
const resolution = { status: 'Resolved', rootCause: 'No timeout', fix: 'Set timeout to two seconds' }

async function setup(name = 'Alpha', criticality = 'Low') {
  const project = await request('POST', '', 201, { name })
  const path = '/' + project._id
  const { _id: componentId } = await request('POST', path + '/components', 201, { ...component, criticality })
  const list = path + '/releases'
  const fields = { ...details, componentId }
  return { path, list, fields, componentId }
}

async function addIncident({ path, componentId }, preventionCheck) {
  const list = path + '/incidents'
  const open = await request('POST', list, 201, { componentId, title: 'Slow retry', severity: 'High' })
  const item = list + '/' + open._id
  if (preventionCheck) await request('PATCH', item, 200, { ...resolution, preventionCheck })
  return item
}

async function create(parent) {
  const release = await request('POST', parent.list, 201, parent.fields)
  const item = parent.list + '/' + release._id
  const checks = release.checklist.map(check => item + '/checklist/' + check._id)
  return { release, item, checks, statusPath: item + '/status' }
}

test('release stores trimmed metadata, real references, timestamps and distinct item IDs', async () => {
  const { list, path, fields, componentId } = await setup()
  assert.deepEqual(await request('GET', list, 200), [])
  const release = await request('POST', list, 201, {
    version: ' v1.0 ', changeSummary: ' Adjust retry limits  ', componentId: ' ' + componentId + ' ',
  })
  assert.equal(release.version, details.version)
  assert.equal(release.changeSummary, details.changeSummary)
  assert.equal(release.status, 'Pending')
  assert.equal(release.riskLevel, 'Low')
  assert.equal(release.projectId, path.slice(1))
  assert.equal(release.componentId, componentId)
  assert.ok(Date.parse(release.createdAt) && Date.parse(release.updatedAt))
  assert.equal(release.checklist.length, 3)
  assert.equal(new Set(release.checklist.map(check => check._id)).size, 3)
  const stored = await mongoose.connection.db.collection('releases').findOne({
    projectId: new mongoose.Types.ObjectId(release.projectId),
    componentId: new mongoose.Types.ObjectId(fields.componentId),
  })
  assert.equal(stored._id.toString(), release._id)
  for (const [index, check] of stored.checklist.entries()) {
    assert.ok(check._id instanceof mongoose.Types.ObjectId)
    assert.equal(check._id.toString(), release.checklist[index]._id)
    assert.equal(check.completed, false)
  }
  assert.deepEqual(await request('GET', list + '/' + release._id, 200), release)
})

test('snapshots keep risk and text after edits and deletions, history stays newest-created first', async () => {
  const alpha = await setup()
  const beta = await setup('Beta')
  const other = await request('POST', alpha.path + '/components', 201, { ...component, name: 'Store' })
  await addIncident({ ...alpha, componentId: other._id }, 'Wrong component')
  await addIncident({ ...alpha, componentId: other._id })
  await addIncident(beta, 'Wrong project')
  const first = await addIncident(alpha, ' Check  API timeouts ')
  const second = await addIncident(alpha, 'CHECK api\n TIMEOUTS')
  await addIncident(alpha, 'confirm ROLLBACK plan')
  const { release: old, item, checks } = await create(alpha)
  assert.equal(old.riskLevel, 'Low')
  assert.equal(old.checklist.length, 4)
  assert.equal(old.checklist[3].description, 'Check API timeouts')

  await request('PATCH', second, 200, { preventionCheck: 'Verify retry count' })
  const open = await addIncident(alpha)
  await request('PATCH', open, 200, { status: 'Investigating' })
  const next = await request('POST', alpha.list, 201, { ...alpha.fields, version: 'v2' })
  assert.equal(next.riskLevel, 'High')
  assert.deepEqual(next.checklist.slice(3).map(check => check.description),
    ['Check API timeouts', 'Verify retry count'])
  assert.ok(next.checklist.every(check => !check.completed))
  await request('DELETE', first, 204)
  await request('DELETE', second, 204)
  await request('DELETE', open, 204)
  await request('PATCH', alpha.path + '/components/' + alpha.componentId, 200, { criticality: 'Medium' })
  const latest = await request('POST', alpha.list, 201, { ...alpha.fields, version: 'v3' })
  assert.equal(latest.riskLevel, 'Medium')
  assert.equal(latest.checklist.length, 3)
  assert.deepEqual(await request('GET', item, 200), old)
  const ticked = await request('PATCH', checks[3], 200, { completed: true })
  assert.deepEqual(ticked.checklist[3], { ...old.checklist[3], completed: true })
  assert.deepEqual(await request('GET', alpha.list, 200), [latest, next, ticked])
})

for (const outcome of ['Successful', 'Failed']) {
  test('explicit readiness, persistent ticks and final ' + outcome + ' without automatic incidents', async () => {
    const parent = await setup('Alpha', 'High')
    const { release, item, checks, statusPath } = await create(parent)
    assert.equal(release.riskLevel, 'High')
    for (const status of ['Pending', 'Ready', 'Successful', 'Failed']) {
      await request('PATCH', statusPath, 409, { status })
    }
    await Promise.all(checks.map(path => request('PATCH', path, 200, { completed: true })))
    const saved = await request('GET', item, 200)
    assert.equal(saved.status, 'Pending')
    assert.deepEqual(saved.checklist, release.checklist.map(check => ({ ...check, completed: true })))
    await request('PATCH', statusPath, 409, { status: outcome })
    await request('PATCH', checks[1], 200, { completed: false })
    await request('PATCH', statusPath, 409, { status: 'Ready' })
    await request('PATCH', checks[1], 200, { completed: true })
    const ready = await request('PATCH', statusPath, 200, { status: ' Ready ' })
    assert.equal(ready.status, 'Ready')
    await request('PATCH', checks[0], 409, { completed: false })
    for (const status of ['Ready', 'Pending']) await request('PATCH', statusPath, 409, { status })
    const final = await request('PATCH', statusPath, 200, { status: outcome })
    assert.equal(final.status, outcome)
    for (const status of ['Pending', 'Ready', 'Successful', 'Failed']) {
      await request('PATCH', statusPath, 409, { status })
    }
    await request('PATCH', checks[0], 409, { completed: false })
    await request('PATCH', item, 404, { version: 'v3' })
    await request('DELETE', item, 404)
    assert.deepEqual(await request('GET', item, 200), final)
    assert.deepEqual(await request('GET', parent.path + '/incidents', 200), [])
    await request('DELETE', parent.path + '/components/' + parent.componentId, 409)
    await request('DELETE', parent.path, 409)
  })
}

test('only the allowed fields and types are accepted, including server-owned values', async () => {
  const parent = await setup()
  const { list, fields } = parent
  const { item, release, checks, statusPath } = await create(parent)
  for (const body of [undefined, null, [], {}]) {
    await request('POST', list, 400, body)
    await request('PATCH', checks[0], 400, body)
    await request('PATCH', statusPath, 400, body)
  }
  for (const key of Object.keys(fields)) {
    for (const value of [undefined, null, '  ', 3, false, ['value']]) {
      await request('POST', list, 400, { ...fields, [key]: value })
    }
  }
  for (const extra of [
    { status: 'Pending' }, { riskLevel: 'Low' }, { checklist: [] }, { projectId: release.projectId },
    { createdAt: 'now' }, { _id: release._id }, { $set: fields },
  ]) await request('POST', list, 400, { ...fields, ...extra })
  for (const completed of ['false', 1, null, [], {}]) {
    await request('PATCH', checks[0], 400, { completed })
  }
  for (const status of ['Open', 'ready', ' ', 1, null, ['Ready'], {}]) {
    await request('PATCH', statusPath, 400, { status })
  }
  await request('PATCH', checks[0], 400, { completed: true, description: 'Replacement' })
  await request('PATCH', statusPath, 400, { status: 'Ready', componentId: fields.componentId })
  assert.deepEqual(await request('GET', item, 200), release)
  assert.deepEqual(await request('GET', list, 200), [release])
})

test('rejects malformed IDs, missing records and out-of-project or out-of-release references', async () => {
  const alpha = await setup()
  const beta = await setup('Beta')
  const { item, release } = await create(alpha)
  const other = await request('POST', alpha.list, 201, { ...alpha.fields, version: 'v2' })
  const tick = { completed: true }
  const missing = new mongoose.Types.ObjectId().toString()
  for (const [id, code] of [['bad-id', 400], [missing, 404]]) {
    const list = '/' + id + '/releases'
    await request('GET', list, code)
    await request('POST', list, code, alpha.fields)
    await request('POST', alpha.list, code, { ...alpha.fields, componentId: id })
    await request('PATCH', item + '/checklist/' + id, code, tick)
    for (const path of [list + '/' + release._id, alpha.list + '/' + id]) {
      await request('GET', path, code)
      await request('PATCH', path + '/status', code, { status: 'Ready' })
      await request('PATCH', path + '/checklist/' + release.checklist[0]._id, code, tick)
    }
  }
  await request('POST', beta.list, 404, alpha.fields)
  await request('POST', alpha.list, 404, beta.fields)
  const wrong = beta.list + '/' + release._id
  await request('GET', wrong, 404)
  await request('PATCH', wrong + '/status', 404, { status: 'Ready' })
  await request('PATCH', wrong + '/checklist/' + release.checklist[0]._id, 404, tick)
  await request('PATCH', item + '/checklist/' + other.checklist[0]._id, 404, tick)
  assert.deepEqual(await request('GET', item, 200), release)
  assert.deepEqual(await request('GET', beta.list, 200), [])
})

function send(method, path, body) {
  return fetch(url + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
}

test('Ready versus untick and conflicting outcomes each allow only one winner', async () => {
  const { item, checks, statusPath } = await create(await setup())
  await Promise.all(checks.map(path => request('PATCH', path, 200, { completed: true })))
  const [ready, untick] = await Promise.all([
    send('PATCH', statusPath, { status: 'Ready' }),
    send('PATCH', checks[0], { completed: false }),
  ])
  const saved = await request('GET', item, 200)
  if (ready.status === 200) {
    assert.equal(untick.status, 409)
    assert.equal(saved.status, 'Ready')
    assert.ok(saved.checklist.every(check => check.completed))
  } else {
    assert.equal(ready.status, 409)
    assert.equal(untick.status, 200)
    assert.equal(saved.status, 'Pending')
    assert.equal(saved.checklist[0].completed, false)
    await request('PATCH', checks[0], 200, { completed: true })
    await request('PATCH', statusPath, 200, { status: 'Ready' })
  }
  const results = await Promise.all(['Successful', 'Failed'].map(status => send('PATCH', statusPath, { status })))
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409])
  const winner = await results.find(result => result.ok).json()
  assert.deepEqual(await request('GET', item, 200), winner)
})

test('creating a release concurrently with component deletion cannot leave an orphan', async () => {
  const { path, componentId, list, fields } = await setup()
  const [createResponse, remove] = await Promise.all([
    send('POST', list, fields),
    send('DELETE', path.toUpperCase() + '/components/' + componentId),
  ])
  const releases = await request('GET', list, 200)
  const components = await request('GET', path + '/components', 200)
  if (createResponse.status === 201) {
    assert.equal(remove.status, 409)
    assert.equal(releases[0].componentId, components[0]._id)
  } else {
    assert.equal(createResponse.status, 404)
    assert.equal(remove.status, 204)
    assert.deepEqual(releases, [])
    assert.deepEqual(components, [])
  }
})

test('a Low incident raises only its own component to Medium until resolution', async () => {
  const parent = await setup()
  const other = await request('POST', parent.path + '/components', 201, { ...component, name: 'Reports' })
  await addIncident({ ...parent, componentId: other._id })
  const incident = await addIncident(parent)
  await request('PATCH', incident, 200, { status: 'Investigating', severity: 'Low' })
  const first = await create(parent)
  assert.equal(first.release.riskLevel, 'Medium')
  assert.equal(first.release.checklist.length, 3)

  await request('PATCH', incident, 400, { ...resolution, preventionCheck: '   ' })
  const incidents = await request('GET', parent.path + '/incidents', 200)
  const current = incidents.find(item => item.componentId === parent.componentId)
  assert.ok(current)
  assert.equal(current.status, 'Investigating')
  assert.equal(current.resolvedAt, null)

  await request('PATCH', incident, 200, { ...resolution, preventionCheck: 'Check retry timeout' })
  const next = await request('POST', parent.list, 201, { ...parent.fields, version: 'v2' })
  assert.equal(next.riskLevel, 'Low')
  assert.deepEqual(next.checklist.slice(3).map(item => item.description), ['Check retry timeout'])
  assert.deepEqual(await request('GET', first.item, 200), first.release)
})

test('a single unchecked prevention check blocks Ready even after its incident is deleted', async () => {
  const parent = await setup()
  const incident = await addIncident(parent, 'Verify timeout recovery')
  const { item, checks, statusPath } = await create(parent)
  assert.equal(checks.length, 4)
  await request('DELETE', incident, 204)
  for (const path of checks.slice(0, 3)) await request('PATCH', path, 200, { completed: true })
  const pending = await request('GET', item, 200)
  assert.equal(pending.status, 'Pending')
  assert.equal(pending.checklist[3].description, 'Verify timeout recovery')
  assert.deepEqual(pending.checklist.map(check => check.completed), [true, true, true, false])
  await request('PATCH', statusPath, 409, { status: 'Ready' })
  assert.deepEqual(await request('GET', item, 200), pending)

  const complete = await request('PATCH', checks[3], 200, { completed: true })
  assert.equal(complete.status, 'Pending')
  await request('PATCH', statusPath, 409, { status: 'Failed' })
  const ready = await request('PATCH', statusPath, 200, { status: 'Ready' })
  assert.equal(ready.status, 'Ready')
  await request('PATCH', checks[3], 409, { completed: false })
  assert.deepEqual(await request('GET', item, 200), ready)
})

test('a final release keeps its original risk, item IDs and ticks after reconnecting to MongoDB', async () => {
  const parent = await setup()
  const resolved = await addIncident(parent, 'Verify retry count')
  const open = await addIncident(parent)
  const { item, release, checks, statusPath } = await create(parent)
  assert.equal(release.riskLevel, 'High')
  assert.equal(release.checklist[3].description, 'Verify retry count')
  for (const path of checks) await request('PATCH', path, 200, { completed: true })
  await request('PATCH', statusPath, 200, { status: 'Ready' })
  const final = await request('PATCH', statusPath, 200, { status: 'Failed' })
  assert.equal(final.status, 'Failed')
  assert.equal(final.riskLevel, release.riskLevel)
  assert.deepEqual(final.checklist, release.checklist.map(check => ({ ...check, completed: true })))
  await request('PATCH', resolved, 200, { preventionCheck: 'Check retry delay' })
  await request('DELETE', open, 204)

  await mongoose.disconnect()
  await connectTestDatabase()
  assert.deepEqual(await request('GET', item, 200), final)
  await request('PATCH', statusPath, 409, { status: 'Successful' })
  await request('PATCH', checks[3], 409, { completed: false })
  assert.deepEqual(await request('GET', parent.list, 200), [final])
})
