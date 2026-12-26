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
