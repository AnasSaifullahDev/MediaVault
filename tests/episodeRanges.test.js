import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeHistory, historyCount, historyActivity, numberedHistory, resizeHistory } from '../src/progressHistory.js'
import { stampChanges, normalizeEntries } from '../src/model.js'
import { summarizeActivity } from '../src/activityPeriods.js'

test('episode ranges and unknown dates survive save and backup normalization', () => {
  const groups = [[1, 2, 1], [3, 3, 2], [4, 4, 4], [5, 5, 7], [6, 7, 8],
    [8, 8, 13], [9, 10, 14], [11, 11, 16], [12, 12, 25]]
  const history = groups.map(([start, end, day]) => ({
    start, end, count: end - start + 1, date: '2026-12-' + String(day).padStart(2, '0'), unit: 'Episode',
  }))
  const [entry] = stampChanges([], [{ id: 'bobt', title: 'bobt', type: 'Anime', status: 'Completed',
    currentProgress: 12, totalProgress: 12, progressUnit: 'Episode', progressHistory: history }])
  assert.deepEqual(normalizeEntries([entry])[0].progressHistory, history)
  assert.equal(historyCount(history), 12)
  assert.deepEqual(entry.activityDaily['2026-12-14'], { Episode: 2 })
  assert.deepEqual(summarizeActivity([entry], 'today', new Date(2026, 11, 25)).units, [['Episode', 1]])
  const unknown = { start: 12, end: 12, count: 1, date: '', unit: 'Episode' }
  assert.equal(normalizeHistory([unknown])[0].date, '')
  assert.deepEqual(historyActivity([unknown]).activity, {})
})

test('legacy counts can be numbered and resizing retains ranges', () => {
  const rows = numberedHistory([{ count: 3, date: '', unit: 'Episode' }])
  assert.equal(rows[0].end, 3)
  assert.deepEqual(resizeHistory(rows, 2, 'Episode')[0], { ...rows[0], count: 2, end: 2 })
  assert.equal(resizeHistory(rows, 5, 'Episode', '2026-12-01')[1].start, 4)
})
