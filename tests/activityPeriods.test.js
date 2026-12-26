import test from 'node:test'
import assert from 'node:assert/strict'
import { activityRange, summarizeActivity } from '../src/activityPeriods.js'
import { stampChanges } from '../src/model.js'

test('activity ranges roll back from today with inclusive endpoints', () => {
  const now = new Date(2026, 11, 26, 12)
  const starts = { today: '2026-12-26', week: '2026-12-20', month: '2026-11-26',
    three: '2026-09-26', four: '2026-08-26', year: '2025-12-26' }
  for (const [period, start] of Object.entries(starts)) {
    assert.deepEqual(activityRange(period, now), { start, end: '2026-12-26' })
  }
  assert.equal(activityRange('month', new Date(2026, 2, 31, 12)).start, '2026-02-28')
  assert.equal(activityRange('year', new Date(2024, 1, 29, 12)).start, '2023-02-28')
})

test('exact days take precedence and ambiguous monthly totals are not guessed', () => {
  const entries = [{ status: 'Completed', startDate: '2026-01-06', finishDate: '2025-12-15',
    activity: { '2026-01': { Episode: 8 }, '2025-12': { Episode: 3 } },
    activityDaily: { '2026-01-06': { Episode: 2 } } }]
  const now = new Date(2026, 0, 8, 12)
  const week = summarizeActivity(entries, 'week', now)
  assert.deepEqual(week.units, [['Episode', 2]])
  assert.equal(week.unallocated, true)
  assert.deepEqual(summarizeActivity(entries, 'three', now).units, [['Episode', 11]])
  assert.equal(summarizeActivity(entries, 'three', now).finished, 1)
})

test('progress changes record daily activity alongside monthly totals', () => {
  const before = { id: 'one', currentProgress: 1, progressUnit: 'Episode' }
  const [after] = stampChanges([before], [{ ...before, currentProgress: 3 }])
  assert.equal(Object.values(after.activityDaily)[0].Episode, 2)
  assert.equal(Object.values(after.activity)[0].Episode, 2)
})
