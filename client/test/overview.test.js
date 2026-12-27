import assert from 'node:assert/strict'
import { test } from 'node:test'
import { overviewCounts } from '../src/overview.js'

test('a loaded empty project has three zero counts', () => {
  assert.deepEqual(overviewCounts([], [], []), { components: 0, unresolved: 0, releases: 0 })
})

test('only Open and Investigating incidents count, and every release counts', () => {
  const incidents = ['Resolved', 'Open', 'Investigating', 'Resolved'].map(status => ({ status }))
  const releases = ['Pending', 'Ready', 'Successful', 'Failed'].map(status => ({ status }))
  assert.deepEqual(overviewCounts([{}, {}], incidents, releases), {
    components: 2, unresolved: 2, releases: 4,
  })
})

test('a missing list is unknown and does not hide a loaded count', () => {
  assert.deepEqual(overviewCounts(null, [], null), { components: null, unresolved: 0, releases: null })
  assert.deepEqual(overviewCounts([{}], null, []), { components: 1, unresolved: null, releases: 0 })
})

test('counts follow the supplied lists after a resolution or project switch', () => {
  const alpha = [{ status: 'Open' }]
  assert.equal(overviewCounts([{}], alpha, []).unresolved, 1)
  assert.equal(overviewCounts([], [], []).unresolved, 0)
  assert.equal(overviewCounts([{}], alpha, []).unresolved, 1)
  assert.equal(overviewCounts([{}], [{ status: 'Resolved' }], []).unresolved, 0)
})
