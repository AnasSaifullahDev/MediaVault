import test from 'node:test'
import assert from 'node:assert/strict'
import { activityRange, summarizeActivity } from '../src/activityPeriods.js'
import { stampChanges } from '../src/model.js'

test('activity ranges use calendar periods and Monday weeks', () => {
  const now = new Date(2026, 0, 7, 12)
  assert.deepEqual(activityRange('week', now), { start: '2026-01-05', end: '2026-01-07' })
  assert.equal(activityRange('three', now).start, '2025-11-01')
  assert.equal(activityRange('four', now).start, '2025-10-01')
  assert.equal(activityRange('year', now).start, '2026-01-01')
})

test('weekly activity uses daily records and monthly periods retain legacy totals', () => {
  const entries = [{ startDate: '2026-01-06', finishDate: '2025-12-15',
    activity: { '2026-01': { Episode: 8 }, '2025-12': { Episode: 3 } },
    activityDaily: { '2026-01-06': { Episode: 2 } } }]
  const now = new Date(2026, 0, 7, 12)
  assert.deepEqual(summarizeActivity(entries, 'week', now).units, [['Episode', 2]])
  assert.deepEqual(summarizeActivity(entries, 'three', now).units, [['Episode', 11]])
  assert.equal(summarizeActivity(entries, 'three', now).finished, 1)
})

test('progress changes record daily activity alongside monthly totals', () => {
  const before = { id: 'one', currentProgress: 1, progressUnit: 'Episode' }
  const [after] = stampChanges([before], [{ ...before, currentProgress: 3 }])
  assert.equal(Object.values(after.activityDaily)[0].Episode, 2)
  assert.equal(Object.values(after.activity)[0].Episode, 2)
})
