import test from 'node:test'
import assert from 'node:assert/strict'
import {
  planProgressChange, parseDateInput, isFinishBeforeStart, normalizeEntries,
  stampChanges, TYPE_OPTIONS, PROGRESS_UNITS, entryTitleKey, formatProgress,
} from '../src/model.js'

test('progress uses unit prefixes with optional totals', () => {
  assert.equal(formatProgress({ progressUnit: 'Chapter', currentProgress: 12, totalProgress: 100 }), 'Ch 12/100')
  assert.equal(formatProgress({ progressUnit: 'Episode', currentProgress: 1, totalProgress: null }), 'Ep 1')
  assert.equal(formatProgress({ progressUnit: 'Part', currentProgress: 2, totalProgress: 3 }), 'Pt 2/3')
  assert.equal(formatProgress({ progressUnit: 'Unknown', currentProgress: 4, totalProgress: null }), '## 4')
  assert.equal(formatProgress({ progressUnit: 'Page', currentProgress: 8, totalProgress: 20 }), 'Pg 8/20')
})

const entry = { id: 'one', title: 'Example', type: 'Anime', status: 'In Progress',
  currentProgress: 3, totalProgress: 12, progressUnit: 'Episode' }

test('progress respects totals and completion', () => {
  assert.deepEqual(planProgressChange(entry, 12), { action: 'apply', status: 'Completed' })
  for (const value of [-1, 13, 2.5, NaN]) {
    assert.equal(planProgressChange(entry, value).action, 'ignore')
  }
  assert.deepEqual(planProgressChange(entry, 4), { action: 'apply', status: 'In Progress' })
})

test('planned and completed entries require a status choice', () => {
  assert.deepEqual(planProgressChange({ ...entry, status: 'Planned', currentProgress: 0 }, 1),
    { action: 'choose', reason: 'started' })
  assert.deepEqual(planProgressChange({ ...entry, status: 'Completed', currentProgress: 12 }, 11),
    { action: 'choose', reason: 'completed' })
})

test('on hold remains on hold until reaching the total', () => {
  const held = { ...entry, status: 'On Hold' }
  assert.equal(planProgressChange(held, 4).status, 'On Hold')
  assert.equal(planProgressChange(held, 12).status, 'Completed')
  assert.equal(planProgressChange({ ...entry, totalProgress: null }, 100).status, 'In Progress')
})

test('dates accept partial and written values and reject invalid dates', () => {
  assert.equal(parseDateInput('19 Nov 2026'), '2026-11-19')
  assert.equal(parseDateInput('Nov 2026'), '2026-11')
  assert.equal(parseDateInput('29/02/2024'), '2024-02-29')
  assert.equal(parseDateInput('29/02/2025'), null)
  assert.equal(isFinishBeforeStart('2026-11-19', '2026-11'), false)
  assert.equal(isFinishBeforeStart('2026-11-19', '2026-10'), true)
})

test('backup normalization preserves valid entries and retains rejected records', () => {
  const rejected = []
  const result = normalizeEntries([entry, { ...entry, id: 'bad', currentProgress: 99 }], rejected)
  assert.equal(result.length, 1)
  assert.equal(rejected.length, 1)
  assert.deepEqual(result[0].genre, [])
  assert.equal(entryTitleKey(entry), entryTitleKey({ ...entry, title: ' example ' }))
})

test('legacy themes become deduplicated genres when loading', () => {
  const [normalized] = normalizeEntries([{
    ...entry, genre: ['Action', 'Echhi'], themes: ['School', 'Action', 'Isekai'],
  }])
  assert.deepEqual(normalized.genre, ['Action', 'Ecchi', 'School', 'Isekai'])
  assert.equal('themes' in normalized, false)
  assert.deepEqual(normalizeEntries([normalized])[0].genre, normalized.genre)
})

test('changes record activity and completion dates without altering unchanged entries', () => {
  const changed = { ...entry, currentProgress: 12, status: 'Completed' }
  const [saved] = stampChanges([entry], [changed])
  assert.ok(saved.updatedAt)
  assert.ok(saved.finishDate)
  assert.equal(Object.values(saved.activity)[0].Episode, 9)
  assert.equal(stampChanges([entry], [entry])[0], entry)
})

test('every selectable type has a progress unit', () => {
  for (const type of TYPE_OPTIONS) assert.ok(PROGRESS_UNITS[type] || type === 'One-Shot', type)
})
