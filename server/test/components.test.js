import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import app from '../src/app.js'

const dbName = `preflight_components_test_${new mongoose.Types.ObjectId()}`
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

const ollama = { name: 'Ollama', type: 'Integration', criticality: 'High' }

async function createProject(name) {
  const { _id } = await request('POST', '', 201, { name })
  return '/' + _id
}

test('Alpha owns Ollama, Beta cannot change or delete it, and only empty projects can be deleted', async () => {
  const alpha = await createProject('Alpha')
  const beta = await createProject('Beta')
  const list = alpha + '/components'
  assert.deepEqual(await request('GET', list, 200), [])
  const original = await request('POST', list, 201, ollama)
  const item = '/components/' + original._id
  assert.equal('/' + original.projectId, alpha)
  assert.equal(original.description, '')
  assert.deepEqual(await request('GET', beta + '/components', 200), [])
  await request('PATCH', beta + item, 404, { name: 'Changed through Beta' })
  assert.deepEqual(await request('GET', list, 200), [original])
  await request('DELETE', beta + item, 404)
  await request('DELETE', alpha, 409)
  assert.deepEqual(await request('GET', list, 200), [original])
  assert.equal((await request('GET', alpha, 200)).name, 'Alpha')

  const spare = await request('POST', list, 201, { ...ollama, name: 'Spare' })
  await request('DELETE', list + '/' + spare._id, 204)
  assert.deepEqual(await request('GET', list, 200), [original])
  await request('DELETE', alpha, 409)
  await request('DELETE', beta, 204)
  await request('DELETE', alpha + item, 204)
  assert.deepEqual(await request('GET', list, 200), [])
  await request('DELETE', alpha, 204)
})

test('components persist trimmed values, ObjectId references, timestamps and partial edits', async () => {
  const project = await createProject('Alpha')
  const list = project + '/components'
  const created = await request('POST', list, 201, {
    name: '  Ollama ', type: ' Integration ', criticality: ' High ', description: '  Local service  ',
  })
  assert.match(created._id, /^[a-f\d]{24}$/)
  assert.equal(created.name, 'Ollama')
  assert.equal(created.type, 'Integration')
  assert.equal(created.criticality, 'High')
  assert.equal(created.description, 'Local service')
  assert.ok(Date.parse(created.createdAt) && Date.parse(created.updatedAt))
  const projectId = new mongoose.Types.ObjectId(project.slice(1))
  const stored = await mongoose.connection.db.collection('components').findOne({ projectId })
  assert.equal(stored._id.toString(), created._id)

  const item = list + '/' + created._id
  const renamed = await request('PATCH', item, 200, { name: ' Local inference ' })
  assert.equal(renamed.name, 'Local inference')
  assert.equal(renamed.description, created.description)
  assert.equal(renamed.criticality, created.criticality)
  assert.equal(renamed.type, created.type)
  for (const [type, criticality] of [
    ['Frontend', 'Low'], ['Backend', 'Medium'], ['Database', 'High'], ['Other', 'Low'],
  ]) {
    const changed = await request('PATCH', item, 200, { type, criticality, description: '   ' })
    assert.equal(changed.name, renamed.name)
    assert.equal(changed.type, type)
    assert.equal(changed.criticality, criticality)
    assert.equal(changed.description, '')
    assert.equal(changed.projectId, created.projectId)
    assert.equal(changed.createdAt, created.createdAt)
    assert.deepEqual(await request('GET', list, 200), [changed])
  }
})

test('invalid input, unknown fields and changing the parent are rejected without changing data', async () => {
  const alpha = await createProject('Alpha')
  const beta = await createProject('Beta')
  const list = alpha + '/components'
  const original = await request('POST', list, 201, ollama)
  const item = list + '/' + original._id
  for (const body of [undefined, null, [], {}]) {
    await request('POST', list, 400, body)
    await request('PATCH', item, 400, body)
  }
  for (const key of Object.keys(ollama)) {
    await request('POST', list, 400, { ...ollama, [key]: undefined })
  }
  for (const invalid of [
    { name: '  ' }, { name: 1 }, { description: false }, { description: null },
    { type: [] }, { type: 'UI' }, { type: 'backend' }, { type: '' },
    { criticality: ' ' }, { criticality: 'Critical' }, { criticality: 3 },
    { projectId: beta.slice(1) }, { projectId: alpha.slice(1) }, { _id: original._id },
    { updatedAt: '' }, { status: 'Open' }, { $set: { name: 'Invalid' } },
  ]) {
    await request('POST', list, 400, { ...ollama, ...invalid })
    await request('PATCH', item, 400, invalid)
  }
  assert.deepEqual(await request('GET', list, 200), [original])
  assert.deepEqual(await request('GET', beta + '/components', 200), [])
})

test('malformed IDs return 400 and missing projects or components return 404', async () => {
  const project = await createProject('Alpha')
  const missing = '/' + new mongoose.Types.ObjectId()
  for (const [path, status] of [['/bad-id', 400], [missing, 404]]) {
    await request('GET', path + '/components', status)
    await request('POST', path + '/components', status, ollama)
    for (const item of [path + '/components' + missing, project + '/components' + path]) {
      await request('PATCH', item, status, { name: 'Updated' })
      await request('DELETE', item, status)
    }
  }
  assert.deepEqual(await request('GET', project + '/components', 200), [])
})

test('simultaneous first component creation and project deletion cannot leave an orphan', async () => {
  const project = await createProject('Alpha')
  const [create, remove] = await Promise.all([
    fetch(url + project + '/components', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ollama),
    }),
    fetch(url + project.toUpperCase(), { method: 'DELETE' }),
  ])
  const projectId = new mongoose.Types.ObjectId(project.slice(1))
  const count = await mongoose.connection.db.collection('components').countDocuments({ projectId })
  if (create.status === 201) {
    assert.equal(remove.status, 409)
    assert.equal(count, 1)
    await request('GET', project, 200)
  } else {
    assert.equal(create.status, 404)
    assert.equal(remove.status, 204)
    assert.equal(count, 0)
    await request('GET', project, 404)
  }
})
