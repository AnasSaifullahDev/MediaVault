import test from 'node:test'
import assert from 'node:assert/strict'
import { calendarRecords } from '../src/calendarActivity.js'

test('single-part movie appears on its start and finish date without progress history', () => {
  const movie = { id: 'movie', title: 'Avengers: Doomsday', status: 'Completed', startDate: '2026-12-17',
    finishDate: '2026-12-17', activity: {}, activityDaily: {} }
  assert.deepEqual(calendarRecords([movie], '2026-12-17'), [
    { id: 'movie', title: 'Avengers: Doomsday', entry: movie, events: ['Started', 'Finished'], rows: [] },
  ])
  assert.deepEqual(calendarRecords([movie], '2026-12-18'), [])
})

test('separate dates and progress appear together without duplicate entries', () => {
  const entry = { id: 'series', title: 'Series', status: 'Completed', startDate: '2026-12-01', finishDate: '2026-12-17',
    progressHistory: [{ date: '2026-12-01', count: 2, unit: 'Episode', start: 1, end: 2 }],
    activityDaily: { '2026-12-01': { Episode: 2 } } }
  const [record] = calendarRecords([entry], '2026-12-01')
  assert.deepEqual(record.events, ['Started'])
  assert.equal(record.rows.length, 1)
  assert.deepEqual(calendarRecords([entry], '2026-12-17')[0].events, ['Finished'])
  assert.deepEqual(calendarRecords([{ ...entry, startDate: '2026-12' }], '2026-12-02'), [])
})

test('unfinished legacy entry shows the latest chapter without claiming completion', () => {
  const entry = { id: 'big-deal', title: 'Lookism: Big Deal', status: 'In Progress',
    currentProgress: 7, progressUnit: 'Chapter', startDate: '2026-12-15', finishDate: '2026-12-25' }
  const [record] = calendarRecords([entry], '2026-12-25')
  assert.deepEqual(record.events, [])
  assert.deepEqual(record.rows, [{ start: 7, end: 7, count: 1, unit: 'Chapter' }])
  assert.deepEqual(record.entry, entry)
})

test('unfinished entries retain the entire saved chapter range on each date', () => {
  const entry = { id: 'reader', title: "Omniscient Reader's Viewpoint", status: 'In Progress',
    currentProgress: 182, progressUnit: 'Chapter', finishDate: '2026-12-25',
    progressHistory: [
      { date: '2026-12-13', count: 9, unit: 'Chapter', start: 162, end: 170 },
      { date: '2026-12-25', count: 12, unit: 'Chapter', start: 171, end: 182 },
    ] }
  assert.deepEqual(calendarRecords([entry], '2026-12-13')[0].rows, [entry.progressHistory[0]])
  const [record] = calendarRecords([entry], '2026-12-25')
  assert.deepEqual(record.rows, [entry.progressHistory[1]])
  assert.deepEqual(record.events, [])
})
