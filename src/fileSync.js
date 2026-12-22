import { normalizeEntries } from './model.js'

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]))
  }
  return value
}

function sameEntry(a, b) {
  return JSON.stringify(stableValue(a)) === JSON.stringify(stableValue(b))
}

// Three-way merge. A null baseline means two existing libraries are being joined.
function mergeLibraries(base, local, remote) {
  const maps = [base || [], local, remote].map((entries) => new Map(entries.map((entry) => [entry.id, entry])))
  const ids = new Set([...maps[1].keys(), ...maps[2].keys(), ...maps[0].keys()])
  const entries = []
  const conflicts = []
  for (const id of ids) {
    const [before, here, there] = maps.map((map) => map.get(id))
    let chosen
    if (sameEntry(here, there)) chosen = here
    else if (base !== null && sameEntry(here, before)) chosen = there
    else if (base !== null && sameEntry(there, before)) chosen = here
    else if (base === null && !here) chosen = there
    else if (base === null && !there) chosen = here
    else {
      conflicts.push({ id, local: here, remote: there })
      chosen = here
    }
    if (chosen) entries.push(chosen)
  }
  return { entries, conflicts }
}

function resolveConflicts(merged, side) {
  const entries = new Map(merged.entries.map((entry) => [entry.id, entry]))
  for (const conflict of merged.conflicts) {
    const choice = conflict[side]
    if (choice) entries.set(conflict.id, choice)
    else entries.delete(conflict.id)
  }
  return [...entries.values()]
}

function parseSyncFile(text) {
  if (!text.trim()) return []
  const data = JSON.parse(text)
  const list = Array.isArray(data) ? data : data?.entries
  if (!Array.isArray(list)) throw new Error('This file does not contain a media library.')
  const rejected = []
  const entries = normalizeEntries(list, rejected)
  if (rejected.length || new Set(entries.map((entry) => entry.id)).size !== entries.length) {
    throw new Error('This file contains invalid or duplicate entries. Import a backup to inspect it first.')
  }
  return entries
}

function serializeSyncFile(entries) {
  return JSON.stringify({ app: 'MediaVault', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2)
}

export { sameEntry, mergeLibraries, resolveConflicts, parseSyncFile, serializeSyncFile }
