import test from 'node:test'
import assert from 'node:assert/strict'
import { stampChanges, normalizeEntries } from '../src/model.js'
import { historyFor, historyActivity, resizeHistory } from '../src/progressHistory.js'
import { summarizeActivity, dailyActivityDetails } from '../src/activityPeriods.js'

test('dated initial progress sets entry dates and counts in the correct periods', () => {
  const dates = [1, 1, 2, 4, 7, 8, 8, 13, 14, 14, 16, 25]
  const history = dates.map((day) => ({ date: `2026-12-${String(day).padStart(2, '0')}`, count: 1, unit: 'Episode' }))
  const [entry] = stampChanges([], [{ id: 'bobt', title: 'bobt', type: 'Anime', status: 'Completed',
    currentProgress: 12, totalProgress: 12, progressUnit: 'Episode', progressHistory: history }])
  assert.equal(entry.startDate, '2026-12-01')
  assert.equal(entry.finishDate, '2026-12-25')
  const now = new Date(2026, 11, 25, 12)
  assert.deepEqual(summarizeActivity([entry], 'month', now).units, [['Episode', 12]])
  assert.deepEqual(summarizeActivity([entry], 'week', now).units, [['Episode', 1]])
  assert.equal(dailyActivityDetails([entry], 'month', now).length, 9)
  assert.equal(normalizeEntries([entry])[0].progressHistory.length, 12)
  assert.equal(normalizeEntries([entry])[0].progressHistory[0].date, '2026-12-01')
})

test('backdated changes and corrections rebuild activity without counting unknown dates', () => {
  const old = { id: 'one', title: 'One', currentProgress: 2, progressUnit: 'Episode',
    progressHistory: [{ date: '2026-12-01', count: 1, unit: 'Episode' }, { date: '', count: 1, unit: 'Episode' }] }
  const history = resizeHistory(historyFor(old), 3, 'Episode', '2026-12-08')
  const [updated] = stampChanges([old], [{ ...old, currentProgress: 3, progressHistory: history }])
  assert.deepEqual(updated.activity['2026-12'], { Episode: 2 })
  assert.deepEqual(historyActivity(resizeHistory(history, 2, 'Episode')).activity['2026-12'], { Episode: 1 })
})
