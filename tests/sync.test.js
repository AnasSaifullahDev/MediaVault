import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeLibraries, resolveConflicts, parseSyncFile } from '../src/fileSync.js'

const a = { id: 'a', title: 'A', type: 'Anime', status: 'Planned', currentProgress: 0, totalProgress: null }
const b = { ...a, id: 'b', title: 'B' }

test('initial sync preserves entries from both devices', () => {
  assert.equal(mergeLibraries(null, [a], [b]).entries.length, 2)
})

test('three-way sync propagates deletions and independent changes', () => {
  const result = mergeLibraries([a, b], [a], [{ ...a, title: 'Updated' }, b])
  assert.deepEqual(result.entries, [{ ...a, title: 'Updated' }])
  assert.equal(result.conflicts.length, 0)
})

test('concurrent changes are reported', () => {
  const result = mergeLibraries([a], [{ ...a, title: 'Local' }], [{ ...a, title: 'Remote' }])
  assert.equal(result.conflicts.length, 1)
})

test('invalid sync files are rejected', () => {
  assert.throws(() => parseSyncFile('{"entries":[{}]}'))
  assert.throws(() => parseSyncFile(JSON.stringify([a, a])))
})

test('conflict resolution can keep either side, including a deletion', () => {
  const merged = mergeLibraries([a], [{ ...a, title: 'Local' }], [])
  assert.equal(resolveConflicts(merged, 'local')[0].title, 'Local')
  assert.deepEqual(resolveConflicts(merged, 'remote'), [])
})
