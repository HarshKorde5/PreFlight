import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildChecklist, calculateRisk } from '../src/releaseRules.js'

const defaults = [
  'Run relevant tests',
  'Verify environment configuration',
  'Confirm rollback plan',
]

test('risk follows criticality, unresolved severity and High before Medium', () => {
  const resolved = { status: 'Resolved', severity: 'High' }
  for (const level of ['Low', 'Medium', 'High']) {
    assert.equal(calculateRisk(level, []), level)
    assert.equal(calculateRisk(level, [resolved]), level)
  }
  for (const status of ['Open', 'Investigating']) {
    const high = { status, severity: 'High' }
    for (const severity of ['Low', 'Medium']) {
      const incidents = [resolved, { status, severity }]
      assert.equal(calculateRisk('Low', incidents), 'Medium')
      assert.equal(calculateRisk('High', incidents), 'High')
      assert.equal(calculateRisk('Medium', [...incidents, high]), 'High')
      assert.equal(calculateRisk('Low', [...incidents, high]), 'High')
    }
  }
})

test('defaults come first, only resolutions contribute, and first readable spelling wins', () => {
  const resolved = preventionCheck => ({ status: 'Resolved', preventionCheck })
  const checks = buildChecklist([
    { status: 'Open', preventionCheck: 'Ignore me' },
    resolved('  Check   API\nlimits  '),
    { status: 'Investigating', preventionCheck: 'Ignore me too' },
    resolved('check api LIMITS'), resolved('Check certificates'),
    ...defaults.map(value => resolved(value.toUpperCase().replaceAll(' ', '\t '))),
  ])
  assert.deepEqual(checks, [...defaults, 'Check API limits', 'Check certificates']
    .map(description => ({ description, completed: false })))
  checks[0].completed = true
  assert.deepEqual(buildChecklist([]), defaults.map(description => ({ description, completed: false })))
})

test('resolving the last High incident lowers risk only as far as the remaining work allows', () => {
  const low = { status: 'Open', severity: 'Low' }
  const high = { status: 'Investigating', severity: 'High' }
  const resolvedHigh = { ...high, status: 'Resolved' }
  const resolvedLow = { ...low, status: 'Resolved' }

  assert.equal(calculateRisk('Low', [low, high]), 'High')
  assert.equal(calculateRisk('Low', [high, low]), 'High')
  assert.equal(calculateRisk('Low', [resolvedHigh, low]), 'Medium')
  assert.equal(calculateRisk('Low', [resolvedHigh, resolvedLow]), 'Low')
  assert.equal(calculateRisk('Medium', [resolvedHigh, resolvedLow]), 'Medium')
})

test('similar checks stay distinct while equivalent wording keeps its first position', () => {
  const incidents = [
    'Run relevant tests on staging',
    'Verify API limits',
    ' RUN\tRELEVANT\nTESTS   on staging ',
    'Run relevant tests on production',
    'verify  api limits',
  ].map(preventionCheck => ({ status: 'Resolved', preventionCheck }))

  assert.deepEqual(buildChecklist(incidents).map(item => item.description), [
    ...defaults, 'Run relevant tests on staging', 'Verify API limits', 'Run relevant tests on production',
  ])
})
