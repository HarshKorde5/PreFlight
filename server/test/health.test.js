import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, before, test } from 'node:test'
import mongoose from 'mongoose'
import app from '../src/app.js'

const dbName = `preflight_projects_test_${new mongoose.Types.ObjectId()}`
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

test('create, list, read, partially update and delete persist in MongoDB', async () => {
  assert.deepEqual(await request('GET', '', 200), [])
  const alpha = await request('POST', '', 201, {
    name: '  Alpha ', description: ' Example project  ', repositoryUrl: ' https://example.org/alpha ',
  })
  assert.match(alpha._id, /^[a-f\d]{24}$/)
  assert.equal(alpha.name, 'Alpha')
  assert.equal(alpha.description, 'Example project')
  assert.equal(alpha.repositoryUrl, 'https://example.org/alpha')
  assert.ok(Date.parse(alpha.createdAt) && Date.parse(alpha.updatedAt))

  const beta = await request('POST', '', 201, { name: 'Beta' })
  assert.equal(beta.repositoryUrl, '')
  assert.equal(beta.description, '')
  assert.deepEqual(await request('GET', '', 200), [beta, alpha])

  const path = '/' + alpha._id
  const changed = await request('PATCH', path, 200, { name: ' Alpha 2 ' })
  assert.equal(changed.name, 'Alpha 2')
  assert.equal(changed.description, alpha.description)
  assert.equal(changed.repositoryUrl, alpha.repositoryUrl)
  assert.equal(changed.createdAt, alpha.createdAt)
  assert.equal(changed._id, alpha._id)
  assert.deepEqual(await request('GET', path, 200), changed)
  const cleared = await request('PATCH', path, 200, { repositoryUrl: ' ', description: '' })
  assert.equal(cleared.repositoryUrl, '')
  assert.equal(cleared.description, '')
  assert.equal(cleared.name, 'Alpha 2')

  await request('DELETE', '/' + beta._id, 204)
  assert.deepEqual(await request('GET', '', 200), [cleared])
  await request('GET', '/' + beta._id, 404)
  await request('DELETE', path, 204)
})

test('blank, missing, mistyped and unexpected fields cannot create a project', async () => {
  for (const body of [
    undefined, null, [], {}, { name: ' \t\n ' }, { name: 12 }, { name: ['Alpha'] },
    { name: 'Alpha', description: false }, { name: 'Alpha', repositoryUrl: null },
    { name: 'Alpha', _id: '123' }, { name: 'Alpha', status: 'Open' },
  ]) {
    await request('POST', '', 400, body)
  }
  const broken = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"name":',
  })
  assert.equal(broken.status, 400)
  assert.ok((await broken.json()).message)
  assert.deepEqual(await request('GET', '', 200), [])
})

test('invalid edits and repository URLs leave the original project intact', async () => {
  const project = await request('POST', '', 201, { name: 'Alpha', repositoryUrl: 'http://example.org' })
  const path = '/' + project._id
  for (const repositoryUrl of [
    'example.org', 'ftp://example.org', 'https://', 'https:example.org', 'http:///path',
    'https://bad host', 'https://example.org:99999', 'javascript:alert(1)',
  ]) {
    await request('POST', '', 400, { name: 'Beta', repositoryUrl })
    await request('PATCH', path, 400, { repositoryUrl })
  }
  for (const body of [
    {}, { name: ' ' }, { name: null }, { description: {} }, { repositoryUrl: 5 },
    { _id: project._id }, { createdAt: '' }, { $set: { name: 'Beta' } }, { name: 'Beta', extra: '' },
  ]) {
    await request('PATCH', path, 400, body)
  }
  assert.deepEqual(await request('GET', path, 200), project)
  await request('DELETE', path, 204)
})

test('malformed IDs return 400 and missing projects return 404', async () => {
  const missing = '/' + new mongoose.Types.ObjectId()
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const body = method === 'PATCH' ? { name: 'Alpha' } : undefined
    await request(method, '/bad-id', 400, body)
    await request(method, missing, 404, body)
  }
})
