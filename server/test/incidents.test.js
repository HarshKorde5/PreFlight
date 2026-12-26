import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import app from '../src/app.js'

const dbName = `preflight_incidents_test_${new mongoose.Types.ObjectId()}`
let server
let url

before(async () => {
  assert.ok(process.env.MONGODB_URI, 'Copy .env.example to .env and start MongoDB.')
  await mongoose.connect(process.env.MONGODB_URI, { dbName, serverSelectionTimeoutMS: 3000 })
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

const component = { name: 'Gate API', type: 'Backend', criticality: 'Medium' }
const details = { title: 'Requests timed out', severity: 'High' }
const resolution = {
  status: 'Resolved',
  rootCause: 'The connection pool was exhausted.',
  fix: 'Close idle connections.',
  preventionCheck: 'Run the connection leak test.',
}

async function setup(name = 'Alpha') {
  const project = await request('POST', '', 201, { name })
  const path = '/' + project._id
  const { _id } = await request('POST', path + '/components', 201, component)
  return { path, list: path + '/incidents', componentId: _id }
}

async function openIncident() {
  const parent = await setup()
  const open = await request('POST', parent.list, 201, { ...details, componentId: parent.componentId })
  return { ...parent, open, item: parent.list + '/' + open._id }
}

test('create and edit save trimmed details and both ObjectId references in MongoDB', async () => {
  const { path, list, componentId } = await setup()
  assert.deepEqual(await request('GET', list, 200), [])
  const created = await request('POST', list, 201, {
    componentId, title: '  Requests timed out ', description: '  At checkout. ', severity: ' High ',
  })
  assert.equal(created.projectId, path.slice(1))
  assert.equal(created.componentId, componentId)
  assert.equal(created.title, details.title)
  assert.equal(created.description, 'At checkout.')
  assert.equal(created.severity, 'High')
  assert.equal(created.status, 'Open')
  assert.equal(created.resolvedAt, null)
  assert.deepEqual([created.rootCause, created.fix, created.preventionCheck], ['', '', ''])
  assert.ok(Date.parse(created.createdAt) && Date.parse(created.updatedAt))
  const saved = await mongoose.connection.db.collection('incidents').findOne({
    projectId: new mongoose.Types.ObjectId(created.projectId),
    componentId: new mongoose.Types.ObjectId(componentId),
  })
  assert.equal(saved._id.toString(), created._id)
  const edited = await request('PATCH', list + '/' + created._id, 200, {
    title: '  Checkout timeout ', description: '  ', severity: 'Low',
  })
  assert.equal(edited.title, 'Checkout timeout')
  assert.equal(edited.description, '')
  assert.equal(edited.severity, 'Low')
  assert.equal(edited.createdAt, created.createdAt)
  assert.equal(edited.status, 'Open')
  assert.deepEqual(await request('GET', list, 200), [edited])
})

test('direct resolution rejects missing, blank and mistyped values without partial writes', async () => {
  const { list, item, open } = await openIncident()
  for (const key of ['rootCause', 'fix', 'preventionCheck']) {
    for (const value of [undefined, '', '   ', '\t\n', null, 1, ['text']]) {
      await request('PATCH', item, 400, { ...resolution, title: 'Should not change', [key]: value })
      assert.deepEqual(await request('GET', list, 200), [open])
    }
  }
  const start = Date.now()
  const resolved = await request('PATCH', item, 200, {
    status: ' Resolved ', rootCause: ' Pool limit ', fix: ' Close connections ', preventionCheck: ' Load test ',
  })
  assert.equal(resolved.status, 'Resolved')
  assert.equal(resolved.rootCause, 'Pool limit')
  assert.equal(resolved.fix, 'Close connections')
  assert.equal(resolved.preventionCheck, 'Load test')
  assert.ok(Date.parse(resolved.resolvedAt) >= start && Date.parse(resolved.resolvedAt) <= Date.now())
  assert.deepEqual(await request('GET', list, 200), [resolved])
})

test('investigation allows resolution, corrections preserve resolvedAt and reopening is blocked', async () => {
  const { list, item } = await openIncident()
  const investigating = await request('PATCH', item, 200, { status: 'Investigating' })
  assert.equal(investigating.status, 'Investigating')
  assert.equal(investigating.resolvedAt, null)
  await request('PATCH', item, 409, { status: 'Open' })
  await request('PATCH', item, 400, { ...resolution, fix: '   ' })
  await request('PATCH', item, 400, { fix: 'Partial' })
  assert.deepEqual(await request('GET', list, 200), [investigating])
  const resolved = await request('PATCH', item, 200, resolution)
  assert.equal(resolved.status, 'Resolved')
  assert.ok(Date.parse(resolved.resolvedAt))
  const corrected = await request('PATCH', item, 200, {
    fix: '  Release each connection after use. ', description: 'Updated timeline',
  })
  assert.equal(corrected.status, 'Resolved')
  assert.equal(corrected.fix, 'Release each connection after use.')
  assert.equal(corrected.description, 'Updated timeline')
  assert.equal(corrected.rootCause, resolution.rootCause)
  assert.equal(corrected.preventionCheck, resolution.preventionCheck)
  assert.equal(corrected.resolvedAt, resolved.resolvedAt)
  for (const key of ['rootCause', 'fix', 'preventionCheck']) {
    await request('PATCH', item, 400, { [key]: '   ' })
  }
  for (const status of ['Open', 'Investigating']) {
    await request('PATCH', item, 409, { status })
  }
  await request('PATCH', item, 400, { resolvedAt: new Date().toISOString() })
  assert.deepEqual(await request('GET', list, 200), [corrected])
})

test('invalid bodies, immutable parents and server-owned fields cannot change an incident', async () => {
  const { list, item, open, componentId } = await openIncident()
  const valid = { ...details, componentId }
  for (const body of [undefined, null, [], {}]) {
    await request('POST', list, 400, body)
    await request('PATCH', item, 400, body)
  }
  for (const key of Object.keys(valid)) {
    await request('POST', list, 400, { ...valid, [key]: undefined })
  }
  for (const fields of [
    { title: ' ' }, { title: false }, { description: null }, { severity: 'Critical' },
    { severity: [] }, { projectId: open.projectId }, { _id: open._id }, { createdAt: 'now' },
    { resolvedAt: 'now' }, { status: 'unknown' }, { status: 1 }, { rootCause: 'Partial' },
    { fix: 'Partial' }, { preventionCheck: 'Partial' }, { $set: { title: 'Incorrect' } },
  ]) {
    await request('POST', list, 400, { ...valid, ...fields })
    await request('PATCH', item, 400, fields)
  }
  for (const status of ['Open', 'Investigating', 'Resolved']) {
    await request('POST', list, 400, { ...valid, ...resolution, status })
    await request('POST', list, 400, { ...valid, status })
  }
  await request('PATCH', item, 400, { componentId })
  await request('PATCH', item, 400, { status: 'Investigating', fix: 'Partial' })
  await request('PATCH', item, 400, { ...resolution, resolvedAt: '2020-01-01' })
  assert.deepEqual(await request('GET', list, 200), [open])
})

test('IDs and the project boundary are enforced on lists, component choices, edits and deletes', async () => {
  const { open, list, componentId } = await openIncident()
  const beta = await setup('Beta')
  const missing = new mongoose.Types.ObjectId().toString()
  for (const [id, code] of [['bad-id', 400], [missing, 404]]) {
    const absent = '/' + id + '/incidents'
    await request('GET', absent, code)
    await request('POST', absent, code, { ...details, componentId })
    await request('POST', list, code, { ...details, componentId: id })
    for (const path of [list + '/' + id, absent + '/' + open._id]) {
      await request('PATCH', path, code, { title: 'Edit' })
      await request('DELETE', path, code)
    }
  }
  await request('POST', list, 400, { ...details, componentId: { id: componentId } })
  await request('POST', beta.list, 404, { ...details, componentId })
  await request('PATCH', beta.list + '/' + open._id, 404, resolution)
  await request('DELETE', beta.list + '/' + open._id, 404)
  await request('PATCH', list + '/' + open._id, 400, { componentId: beta.componentId })
  assert.deepEqual(await request('GET', beta.list, 200), [])
  assert.deepEqual(await request('GET', list, 200), [open])
})

test('open and resolved incidents block component deletion until the last reference is removed', async () => {
  const { path, list, item, componentId } = await openIncident()
  const target = path + '/components/' + componentId
  await request('DELETE', target, 409)
  await request('DELETE', path, 409)
  await request('PATCH', item, 200, resolution)
  const other = await request('POST', list, 201, { ...details, componentId })
  await request('DELETE', list + '/' + other._id, 204)
  await request('DELETE', target, 409)
  await request('DELETE', item, 204)
  await request('DELETE', item, 404)
  assert.deepEqual(await request('GET', list, 200), [])
  await request('DELETE', target, 204)
  await request('DELETE', path, 204)
})

test('racing a new incident and component deletion cannot leave an orphan', async () => {
  const { path, list, componentId } = await setup()
  const [create, remove] = await Promise.all([
    fetch(url + list, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...details, componentId }),
    }),
    fetch(url + path.toUpperCase() + '/components/' + componentId, { method: 'DELETE' }),
  ])
  const incidents = await request('GET', list, 200)
  const components = await request('GET', path + '/components', 200)
  if (create.status === 201) {
    assert.equal(remove.status, 409)
    assert.equal(incidents.length, 1)
    assert.equal(incidents[0].componentId, components[0]._id)
  } else {
    assert.equal(create.status, 404)
    assert.equal(remove.status, 204)
    assert.deepEqual(incidents, [])
    assert.deepEqual(components, [])
  }
})
