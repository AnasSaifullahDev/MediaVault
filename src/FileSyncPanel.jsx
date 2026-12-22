import { useRef, useState } from 'react'
import { normalizeEntries } from './model.js'
import { mergeLibraries, resolveConflicts, parseSyncFile, sameEntry, serializeSyncFile } from './fileSync.js'

const pickerOptions = {
  types: [{ description: 'Media Vault library', accept: { 'application/json': ['.json'] } }],
}

export default function FileSyncPanel({ getEntries, applyEntries }) {
  const connection = useRef(null)
  const [filename, setFilename] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [conflictCount, setConflictCount] = useState(0)
  const resolveChoice = useRef(null)
  const supported = typeof window.showOpenFilePicker === 'function' && typeof window.showSaveFilePicker === 'function'

  async function sync(handle, baseline) {
    const file = await handle.getFile()
    const originalText = await file.text()
    const remote = parseSyncFile(originalText)
    const local = getEntries()
    const merged = mergeLibraries(baseline, normalizeEntries(local), remote)
    let result = merged.entries
    if (merged.conflicts.length) {
      const side = await new Promise((resolve) => {
        resolveChoice.current = resolve
        setConflictCount(merged.conflicts.length)
      })
      resolveChoice.current = null
      setConflictCount(0)
      if (!side) return false
      result = resolveConflicts(merged, side)
    }
    const latestFile = await handle.getFile()
    if (await latestFile.text() !== originalText || !sameEntry(local, getEntries())) {
      throw new Error('The library or sync file changed during sync. Try again.')
    }
    if (!sameEntry(local, result)) {
      const error = applyEntries(result)
      if (error) throw new Error(error)
    }
    const writer = await handle.createWritable()
    try {
      await writer.write(serializeSyncFile(result))
      await writer.close()
    } catch (error) {
      await writer.abort().catch(() => {})
      throw error
    }
    connection.current = { handle, baseline: result }
    setFilename(handle.name)
    setMessage('Synced successfully. Let your cloud folder finish uploading before syncing another device.')
    return true
  }

  async function run(action) {
    setBusy(true)
    setMessage('')
    try {
      if (action === 'sync' && connection.current) {
        await sync(connection.current.handle, connection.current.baseline)
      } else {
        const handle = action === 'open'
          ? (await window.showOpenFilePicker(pickerOptions))[0]
          : await window.showSaveFilePicker({ ...pickerOptions, suggestedName: 'media-vault-sync.json' })
        await sync(handle, null)
      }
    } catch (error) {
      if (error.name !== 'AbortError') setMessage('Sync could not finish. ' + error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mv-section mv-sync-panel" aria-labelledby="sync-title">
      <h2 id="sync-title">Cloud folder sync</h2>
      <p>Choose a JSON file in a folder synced by OneDrive, Dropbox, or another cloud service. Sync manually on each device after the folder finishes updating. Reconnect when you reopen the app.</p>
      {!supported && <p className="mv-note">File access is unavailable in this browser. Use backup import and export, or open Media Vault in a supported desktop browser.</p>}
      {supported && <div className="mv-form-actions">
        {filename ? <>
          <button className="mv-button" disabled={busy} onClick={() => run('sync')}>Sync now</button>
          <button className="mv-button mv-button-secondary" disabled={busy} onClick={() => {
            connection.current = null
            setFilename('')
            setMessage('Disconnected.')
          }}>Disconnect</button>
        </> : <>
          <button className="mv-button" disabled={busy} onClick={() => run('open')}>Connect existing file</button>
          <button className="mv-button mv-button-secondary" disabled={busy} onClick={() => run('create')}>Create sync file</button>
        </>}
      </div>}
      {conflictCount > 0 && <div className="mv-sync-conflict" role="alert">
        <p>{conflictCount} entries changed on both sides. Choose which versions to keep for these entries.</p>
        <div className="mv-form-actions">
          <button className="mv-button" onClick={() => resolveChoice.current?.('local')}>Use this device</button>
          <button className="mv-button mv-button-secondary" onClick={() => resolveChoice.current?.('remote')}>Use cloud file</button>
          <button className="mv-button mv-button-secondary" onClick={() => resolveChoice.current?.(null)}>Cancel</button>
        </div>
      </div>}
      {filename && <p>Connected file: {filename}</p>}
      <p role="status" aria-live="polite">{busy ? 'Syncing?' : message}</p>
    </section>
  )
}
