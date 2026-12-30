import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import PinGrid from './PinGrid.jsx'
import { MobileNavigation, LibraryFilterSheet, MobileViewToggle, MobileColumnsSheet } from './MobileUI.jsx'
import { useStoredPreference, DEFAULT_MOBILE_COLUMNS } from './mobilePreferences.js'
import MobileDashboardMedia from './MobileDashboardMedia.jsx'
import { historyFor, resizeHistory } from './progressHistory.js'
import { EntryCard } from './EntryCard.jsx'
import { EntryForm } from './EntryForm.jsx'
import ThisMonth from './MonthActivity.jsx'
import ActivityCalendar from './ActivityCalendar.jsx'
import { Sidebar, StatusChoiceDialog } from './WorkspaceUI.jsx'
import EntryTable from './EntryTable.jsx'
import MobileTable from './MobileTable.jsx'
import { planProgressChange, popularNames, DEFAULT_GENRE_PILLS, TYPE_OPTIONS, GENRE_OPTIONS, STATUSES, RATINGS, STORAGE_KEY, entryTitleKey, loadLibrary, normalizeEntries, todayISO, stampChanges, parseDateInput } from './model.js'
const DashboardCharts = lazy(() => import('./DashboardCharts.jsx').then((module) => ({ default: module.DashboardCharts })))
const VIEW_KEY = 'mediaVaultView'

function loadView() {
  try {
    return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards'
  } catch {
    return 'cards'
  }
}

const THEME_KEY = 'mediaVaultTheme'

function ImportDialog({ notice, onClose, onConfirm }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className="mv-modal-backdrop mv-entry-dialog" aria-label="Import backup"
    onCancel={(event) => { event.preventDefault(); onClose() }}>
    <section className="mv-modal mv-choice-modal">
      <h2>Import backup</h2>
      <p style={{ whiteSpace: 'pre-line' }}>{notice.message}</p>
      <div className="mv-choice-actions">
        {notice.entries && <button className="mv-button" type="button" onClick={onConfirm}>Import</button>}
        <button className="mv-button mv-button-secondary" type="button" onClick={onClose}>
          {notice.entries ? 'Cancel' : 'Close'}
        </button>
      </div>
    </section>
  </dialog>
}
const SORT_OPTIONS = [
  ['newest', 'Newest added'],
  ['oldest', 'Oldest added'],
  ['updated', 'Recently updated'],
  ['rating', 'Rating (best first)'],
  ['title', 'Title (A–Z)'],
]

function sortEntries(list, sortBy) {
  const added = (entry) => new Date(entry.createdAt).getTime() || 0
  const updated = (entry) => new Date(entry.updatedAt || entry.createdAt).getTime() || 0
  // Masterpiece first, unrated last.
  const ratingRank = (entry) => (entry.rating ? RATINGS.indexOf(entry.rating) : RATINGS.length)
  const sorted = [...list]
  if (sortBy === 'oldest') return sorted.sort((a, b) => added(a) - added(b))
  if (sortBy === 'updated') return sorted.sort((a, b) => updated(b) - updated(a))
  if (sortBy === 'rating') return sorted.sort((a, b) => ratingRank(a) - ratingRank(b) || added(b) - added(a))
  if (sortBy === 'title') return sorted.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
  return sorted.sort((a, b) => added(b) - added(a))
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export default function App() {
  const [library, setLibrary] = useState(loadLibrary)
  const latestLibrary = useRef(library)
  const { entries, rejected, unreadable } = library
  const [theme, setTheme] = useState(loadTheme)
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState('dashboard')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const formOpener = useRef(null)
  const createButton = useRef(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [ratingFilter, setRatingFilter] = useState('All')
  const [genreFilter, setGenreFilter] = useState('All')
  const [startYearFilter, setStartYearFilter] = useState('All')
  const [finishYearFilter, setFinishYearFilter] = useState('All')
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [view, setView] = useState(loadView)
  const [pageLimit, setPageLimit] = useState({ key: '', limit: 24 })
  const popularPills = useMemo(() => ({
    genre: popularNames(entries, 'genre', DEFAULT_GENRE_PILLS, GENRE_OPTIONS),
  }), [entries])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [statusChoice, setStatusChoice] = useState(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const [filterSheetOpen, setFilterSheetOpen] = useState(false)
  const [columnsOpen, setColumnsOpen] = useState(false)
  const [importNotice, setImportNotice] = useState(null)
  const [mobilePreferences, setMobilePreferences] = useStoredPreference('mediaVaultMobilePreferences',
    { buttons: 'icons', current: 'table', recent: 'cards' })
  const [mobileColumns, setMobileColumns] = useStoredPreference('mediaVaultMobileTableColumns', DEFAULT_MOBILE_COLUMNS)

  useLayoutEffect(() => {
    const opener = formOpener.current
    if (isCreateOpen || !opener) return

    const button = opener.isConnected ? opener : createButton.current
    button?.focus()
    formOpener.current = null
  }, [isCreateOpen])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Theme still works for this visit.
    }
  }, [theme])

  const sortedEntries = useMemo(() => sortEntries(entries, 'updated'), [entries])
  const continueEntries = sortedEntries.filter((entry) => entry.status === 'In Progress').slice(0, 4)
  const recentEntries = sortedEntries.filter((entry) => !continueEntries.some((active) => active.id === entry.id)).slice(0, 4)

  const visibleEntries = useMemo(() => sortEntries(entries, sortBy).filter((entry) => {
    const matchesSearch = `${entry.title} ${entry.genre} ${entry.description}`
      .toLowerCase().includes(search.toLowerCase())
    const matchesType = typeFilter === 'All' || entry.type === typeFilter
    const matchesStatus = statusFilter === 'All' || entry.status === statusFilter
    const matchesRating = ratingFilter === 'All' ||
      (ratingFilter === 'Unrated' ? !entry.rating : entry.rating === ratingFilter)
    const matchesGenre = genreFilter === 'All' || entry.genre?.includes(genreFilter)
    const matchesStartYear = startYearFilter === 'All' || entry.startDate?.slice(0, 4) === startYearFilter
    const matchesFinishYear = finishYearFilter === 'All' || entry.finishDate?.slice(0, 4) === finishYearFilter
    return matchesSearch && matchesType && matchesStatus && matchesRating &&
      matchesGenre && matchesStartYear && matchesFinishYear
  }), [entries, sortBy, search, typeFilter, statusFilter, ratingFilter,
    genreFilter, startYearFilter, finishYearFilter])

  const libraryPageKey = JSON.stringify([search, typeFilter, statusFilter, ratingFilter,
    genreFilter, startYearFilter, finishYearFilter, sortBy])
  const visibleLimit = pageLimit.key === libraryPageKey ? pageLimit.limit : 24
  const pageEntries = visibleEntries.slice(0, visibleLimit)

  // Years that actually appear on cards, newest first, for the year filters.
  const entryYears = useMemo(() => {
    const years = (field) => [...new Set(entries.map((entry) => entry[field]?.slice(0, 4))
      .filter((year) => /^\d{4}$/.test(year || '')))].sort().reverse()
    return { start: years('startDate'), finish: years('finishDate') }
  }, [entries])

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      // The view still works for this visit.
    }
  }, [view])

  // Filters that are on, shown as chips that can be removed one by one.
  const activeFilters = [
    search && ['Search', `"${search}"`, () => setSearch('')],
    typeFilter !== 'All' && ['Type', typeFilter, () => setTypeFilter('All')],
    statusFilter !== 'All' && ['Status', statusFilter, () => setStatusFilter('All')],
    ratingFilter !== 'All' && ['Rating', ratingFilter, () => setRatingFilter('All')],
    genreFilter !== 'All' && ['Genre', genreFilter, () => setGenreFilter('All')],
    startYearFilter !== 'All' && ['Started', startYearFilter, () => setStartYearFilter('All')],
    finishYearFilter !== 'All' && ['Finished', finishYearFilter, () => setFinishYearFilter('All')],
  ].filter(Boolean)

  function clearFilters() {
    setSearch('')
    setTypeFilter('All')
    setStatusFilter('All')
    setRatingFilter('All')
    setGenreFilter('All')
    setStartYearFilter('All')
    setFinishYearFilter('All')
    setSortBy('newest')
  }

  const stats = useMemo(() => ({
    total: entries.length,
    completed: entries.filter((entry) => entry.status === 'Completed').length,
    inProgress: entries.filter((entry) => entry.status === 'In Progress').length,
    planned: entries.filter((entry) => entry.status === 'Planned').length,
    onHold: entries.filter((entry) => entry.status === 'On Hold').length,
    dropped: entries.filter((entry) => entry.status === 'Dropped').length,
  }), [entries])

  function commitEntries(update, stamp = true) {
    const current = latestLibrary.current
    try {
      if (localStorage.getItem(STORAGE_KEY) !== current.stored) {
        return 'The saved library changed in another tab. Copy any unsaved edits, then reload before saving.'
      }

      const updated = update(current.entries)
      const entries = stamp ? stampChanges(current.entries, updated) : updated
      const stored = JSON.stringify([...entries, ...current.rejected])

      if (current.unreadable && current.stored !== null) {
        const recoveryKey = `${STORAGE_KEY}:recovery`
        const existingRecovery = localStorage.getItem(recoveryKey)
        if (existingRecovery !== current.stored) {
          const key = existingRecovery === null ? recoveryKey : `${recoveryKey}:${crypto.randomUUID()}`
          localStorage.setItem(key, current.stored)
        }
      }

      localStorage.setItem(STORAGE_KEY, stored)
      const saved = { entries, rejected: current.rejected, stored }
      latestLibrary.current = saved
      setLibrary(saved)
    } catch (error) {
      console.error('Could not save MediaVault entries:', error)
      return 'Could not save the library. Check that browser storage is available and has space, then try again.'
    }
  }

  function setEntries(update) {
    const error = commitEntries(update)
    if (error) window.alert(error)
    return !error
  }

  function exportBackup() {
    const data = JSON.stringify({
      app: 'MediaVault',
      version: 1,
      exportedAt: new Date().toISOString(),
      entries,
    }, null, 2)
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `mediavault-backup-${todayISO()}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  async function importBackup(file) {
    try {
      const parsed = JSON.parse(await file.text())
      const list = Array.isArray(parsed) ? parsed : parsed?.entries
      if (!Array.isArray(list)) throw new Error('No entries were found in this file.')
      const validEntries = normalizeEntries(list)
      if (validEntries.length === 0) throw new Error('No valid entries were found in this file.')

      const current = latestLibrary.current.entries
      const existingIds = new Set(current.map((entry) => entry.id))
      const idsByTitle = new Map()
      for (const entry of current) {
        const key = entryTitleKey(entry)
        if (!idsByTitle.has(key)) idsByTitle.set(key, new Set())
        idsByTitle.get(key).add(entry.id)
      }

      const importedIds = new Set()
      const importedTitles = new Set()
      const imported = validEntries.filter((entry) => {
        const key = entryTitleKey(entry)
        const matchingIds = idsByTitle.get(key)
        const conflictsWithLibrary = matchingIds &&
          (matchingIds.size > 1 || !matchingIds.has(entry.id))
        if (conflictsWithLibrary || importedIds.has(entry.id) || importedTitles.has(key)) return false
        importedIds.add(entry.id)
        importedTitles.add(key)
        return true
      })

      const duplicates = validEntries.length - imported.length
      const broken = list.length - validEntries.length
      const duplicateSummary = `${duplicates} duplicate ${duplicates === 1 ? 'entry will' : 'entries will'} be skipped.`
      if (imported.length === 0) {
        setImportNotice({ message: 'No entries imported. Every valid entry in this backup is a duplicate.' })
        return
      }

      const replaced = imported.filter((entry) => existingIds.has(entry.id)).length
      const message = [
        `Import ${imported.length} ${imported.length === 1 ? 'entry' : 'entries'} from this backup?`,
        `${imported.length - replaced} new, ${replaced} will replace the same entry in your library.`,
        duplicates ? duplicateSummary : '',
        broken ? `${broken} broken ${broken === 1 ? 'entry' : 'entries'} will be skipped.` : '',
        'All your other entries stay as they are.',
      ].filter(Boolean).join('\n')
      setImportNotice({ message, entries: imported, ids: importedIds })
    } catch (importError) {
      setImportNotice({ message: `Could not import this file. ${importError instanceof SyntaxError
        ? 'It is not a valid backup file.'
        : importError.message}` })
    }
  }

  useEffect(() => {
    const receiveBackup = (event) => importBackup({ text: async () => event.detail })
    window.addEventListener('mediavault-native-import', receiveBackup)
    return () => window.removeEventListener('mediavault-native-import', receiveBackup)
  })

  function confirmImport() {
    const { entries: imported, ids } = importNotice
    const error = commitEntries((previous) => [
      ...imported, ...previous.filter((entry) => !ids.has(entry.id)),
    ], false)
    setImportNotice(error ? { message: error } : null)
  }

  function openForm(opener, entry = null) {
    formOpener.current = opener
    setEditingEntry(entry)
    setIsCreateOpen(true)
  }

  function closeForm() {
    setIsCreateOpen(false)
    setEditingEntry(null)
  }

  function saveEntry(values) {
    const key = entryTitleKey(values)
    const duplicate = latestLibrary.current.entries.some((entry) =>
      entry.id !== editingEntry?.id &&
      entryTitleKey(entry) === key,
    )
    if (duplicate) return 'An entry with this title and type already exists.'

    if (values.status === 'Completed' && values.totalProgress === null) {
      window.alert('Enter a valid total before marking an entry Completed.')
      return
    }

    const persist = (entryValues) => {
      const saveError = commitEntries((previous) => editingEntry
        ? previous.map((entry) => entry.id === editingEntry.id ? { ...entry, ...entryValues } : entry)
        : [{ ...entryValues, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...previous])
      if (saveError) return saveError
      closeForm()
    }

    let status = values.status
    let currentProgress = values.currentProgress
    if (editingEntry?.status === 'Completed' && status === 'Completed' &&
      values.totalProgress !== null && currentProgress !== values.totalProgress) {
      setStatusChoice({
        message: 'This entry was Completed. Choose a new status to save the changed progress.',
        cancelLabel: 'Keep editing',
        onChoose: (nextStatus) => {
          const error = persist({ ...values, status: nextStatus })
          if (error) window.alert(error)
        },
        onCancel: () => {},
      })
      return
    }
    if (values.totalProgress !== null && currentProgress === values.totalProgress) {
      status = 'Completed'
    } else if (status === 'Completed') {
      const confirmed = window.confirm(
        'Mark this entry Completed? Current progress will be set equal to the total.',
      )
      if (!confirmed) return
      currentProgress = values.totalProgress
    }
    return persist({ ...values, status, currentProgress })
  }

  function changeStatus(id, nextStatus) {
    const entry = entries.find((item) => item.id === id)
    if (!entry) return

    if (nextStatus === 'Completed') {
      if (!entry.totalProgress || entry.totalProgress <= 0) {
        window.alert('Enter a valid total progress before marking this entry Completed.')
        return
      }
      if ((entry.currentProgress ?? 0) !== entry.totalProgress) {
        const confirmed = window.confirm(
          `Complete "${entry.title}"? Progress will be set to ${entry.totalProgress}.`,
        )
        if (!confirmed) return
      }
      setEntries((previous) => previous.map((item) => item.id === id
        ? { ...item, currentProgress: item.totalProgress, status: 'Completed' }
        : item))
      return
    }
    setEntries((previous) => previous.map((item) => item.id === id
      ? { ...item, status: nextStatus }
      : item))
  }

  function changeProgress(id, nextProgress, date = todayISO()) {
    const entry = entries.find((item) => item.id === id)
    if (nextProgress > (entry?.currentProgress || 0) &&
      (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date || todayISO()) ||
        parseDateInput(date || todayISO()) === null || (date || todayISO()) > todayISO())) {
      window.alert('Choose a valid progress date up to today.')
      return
    }
    const plan = planProgressChange(entry, nextProgress)
    if (plan.action === 'ignore') return
    const apply = (status) => setEntries((previous) => previous.map((item) => item.id === id
      ? { ...item, currentProgress: nextProgress, status,
        progressHistory: resizeHistory(historyFor(item), nextProgress, item.progressUnit, date || todayISO()) }
      : item))

    if (plan.action === 'choose') {
      const completed = plan.reason === 'completed'
      setStatusChoice({
        message: completed
          ? `"${entry.title}" is Completed. Choose a new status to lower its progress.`
          : `You started "${entry.title}". Choose its new status.`,
        cancelLabel: completed ? 'Keep Completed' : 'Cancel',
        onChoose: apply,
        onCancel: () => {},
      })
      return
    }
    apply(plan.status)
  }

  function changeTotal(id, nextTotal) {
    if (nextTotal !== null && (!Number.isInteger(nextTotal) || nextTotal <= 0)) {
      window.alert('Total progress must be a positive whole number.')
      return false
    }
    const entry = entries.find((item) => item.id === id)
    if (!entry) return false
    const current = entry.currentProgress ?? 0

    if (nextTotal !== null && nextTotal < current) {
      window.alert('Total cannot be smaller than current progress.')
      return false
    }

    if (entry.status === 'Completed' &&
      (nextTotal === null || nextTotal > current)) {
      if (nextTotal === null) {
        window.alert('A Completed entry must have a known total. Choose another status first.')
        return false
      }
      const applyTotal = (status) => setEntries((previous) => previous.map((item) => item.id === id
        ? { ...item, totalProgress: nextTotal, status }
        : item))
      setStatusChoice({
        message: `The new total (${nextTotal}) is greater than the current progress (${current}). Choose a new status for "${entry.title}".`,
        cancelLabel: 'Keep Completed (progress locked)',
        onChoose: applyTotal,
        onCancel: () => applyTotal('Completed'),
      })
      return true
    }

    const isNowComplete = nextTotal !== null && current === nextTotal
    return setEntries((previous) => previous.map((item) => item.id === id
      ? {
          ...item,
          totalProgress: nextTotal,
          status: isNowComplete ? 'Completed' : item.status,
        }
      : item))
  }

  function deleteEntry(id) {
    const entry = entries.find((item) => item.id === id)
    if (!entry) return
    if (!window.confirm(`Delete "${entry.title}"? This cannot be undone.`)) return
    setEntries((previous) => previous.filter((item) => item.id !== id))
  }

  const renderCard = (entry, onEdit) => (
    <EntryCard entry={entry} onProgress={changeProgress}
      onStatus={changeStatus} onTotal={changeTotal}
      onDelete={deleteEntry} onEdit={onEdit} />
  )

  const pageTitle = page === 'dashboard'
    ? 'Dashboard'
    : page === 'statistics' ? 'Statistics' : page === 'calendar' ? 'Activity Calendar' : 'All Entries'

  return (
    <div className={`mv-app ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        page={page}
        setPage={setPage}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(prev => !prev)}
        theme={theme}
        onToggleTheme={() => setTheme((previous) => (previous === 'dark' ? 'light' : 'dark'))}
        onExport={exportBackup}
        onImport={importBackup}
        view={view}
        onView={(value) => { setView(value); setPage('entries') }}
      />
      <MobileNavigation page={page} setPage={setPage} moreOpen={moreOpen} setMoreOpen={setMoreOpen}
        onCreate={(event) => openForm(event.currentTarget)} theme={theme}
        onToggleTheme={() => setTheme((previous) => previous === 'dark' ? 'light' : 'dark')}
        onExport={exportBackup} onImport={importBackup} preferences={mobilePreferences}
        setPreferences={setMobilePreferences} columns={mobileColumns} setColumns={setMobileColumns} />
      <main className="mv-main">
        <header className="mv-topbar">
          <div>
            <span className="mv-eyebrow">YOUR PERSONAL LIBRARY</span>
            <h1>{pageTitle}</h1>
          </div>
          <button ref={createButton} className="mv-button" type="button"
            onClick={(event) => openForm(event.currentTarget)}>
            + Create entry
          </button>
        </header>

        {unreadable && <p className="mv-error" role="status">The saved library could not be read. The original data has been kept.</p>}
        {rejected.length > 0 && (
          <p className="mv-note" role="status">
            {rejected.length === 1 ? 'One saved entry could not be loaded and was kept for recovery.'
              : `${rejected.length} saved entries could not be loaded and were kept for recovery.`}
          </p>
        )}

        {page === 'dashboard' && (
          <>
            <section className="mv-section">
              <h2>Continue Watching or Reading</h2>
              <div className="mv-dashboard-desktop"><PinGrid entries={continueEntries}
                renderCard={renderCard} onEdit={openForm} onProgress={changeProgress} continuation /></div>
              <div className="mv-dashboard-mobile"><MobileDashboardMedia view={mobilePreferences.current}
                entries={continueEntries} renderCard={renderCard} onEdit={openForm} onProgress={changeProgress}
                columns={mobileColumns} /></div>
              {!stats.inProgress && <p className="mv-empty">Start an entry to see it here.</p>}
            </section>
            <section className="mv-stats-grid" aria-label="Library statistics">
              {[
                ['Total entries', stats.total],
                ['Completed', stats.completed],
                ['In progress', stats.inProgress],
                ['Planned', stats.planned],
                ['On hold', stats.onHold],
                ['Dropped', stats.dropped],
              ].map(([label, value]) => (
                <article className="mv-stat-card" key={label}>
                  <span>{label}</span><strong>{value}</strong>
                </article>
              ))}
            </section>
            <section className="mv-section">
              <h2>Recently Updated</h2>
              <div className="mv-dashboard-desktop"><PinGrid entries={recentEntries} renderCard={renderCard}
                onEdit={openForm} onProgress={changeProgress} /></div>
              <div className="mv-dashboard-mobile"><MobileDashboardMedia view={mobilePreferences.recent}
                entries={recentEntries} renderCard={renderCard} onEdit={openForm} onProgress={changeProgress}
                columns={mobileColumns} /></div>
              {recentEntries.length === 0 && <p className="mv-empty">{entries.length ? 'Other recent entries will appear here.' : 'Your library is empty. Create your first entry.'}</p>}
            </section>
            {entries.length > 0 && <ThisMonth entries={entries} />}
          </>
        )}

        {page === 'calendar' && <ActivityCalendar entries={entries} />}

        {page === 'statistics' && (
          entries.length ? <Suspense fallback={<p role="status">Loading statistics...</p>}><DashboardCharts entries={entries} /></Suspense> : <p className="mv-empty">Add entries to see statistics.</p>
        )}

        {page === 'entries' && (
          <section className="mv-section">
            <div className="mv-library-toolbar">
              <div>
                <h2>{pageTitle} library</h2>
                <p className="mv-filter-summary" aria-live="polite">
                  {activeFilters.length === 0
                    ? <>Showing all <b>{entries.length}</b> {entries.length === 1 ? 'entry' : 'entries'}</>
                    : <>Showing <b>{visibleEntries.length}</b> of <b>{entries.length}</b> entries
                      {' '}· {activeFilters.length} {activeFilters.length === 1 ? 'filter' : 'filters'} on</>}
                </p>
              </div>
              <input className="mv-search" type="search" aria-label="Search library" value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search titles, genres, descriptions..." />
            </div>
            <div className="mv-mobile-library-tools">
              <button type="button" className="mv-button mv-button-secondary" onClick={() => setFilterSheetOpen(true)}>
                Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}
              </button>
              {view === 'table' && <button type="button" className="mv-button mv-button-secondary"
                onClick={() => setColumnsOpen(true)}>Columns</button>}
              <MobileViewToggle view={view} onView={setView} buttons={mobilePreferences.buttons} />
            </div>
            {columnsOpen && <MobileColumnsSheet columns={mobileColumns} setColumns={setMobileColumns}
              onClose={() => setColumnsOpen(false)} />}
            {filterSheetOpen && <LibraryFilterSheet onClose={() => setFilterSheetOpen(false)}
              onClear={clearFilters} years={entryYears} sortOptions={SORT_OPTIONS}
              filters={{ type: typeFilter, setType: setTypeFilter, status: statusFilter, setStatus: setStatusFilter,
                rating: ratingFilter, setRating: setRatingFilter, genre: genreFilter, setGenre: setGenreFilter,
                start: startYearFilter, setStart: setStartYearFilter, finish: finishYearFilter, setFinish: setFinishYearFilter,
                sort: sortBy, setSort: setSortBy }} />}
            <div className="mv-filters">
              <label>Type
                <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                  <option>All</option>
                  {TYPE_OPTIONS.map((type) => (<option key={type} value={type}>{type}</option>))}
                </select>
              </label>
              <label>Status
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option>All</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <label>Rating
                <select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
                  <option>All</option><option>Unrated</option>
                  {RATINGS.map((rating) => <option key={rating}>{rating}</option>)}
                </select>
              </label>
              <label>Sort by
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <button className="mv-button mv-button-secondary" type="button"
                aria-expanded={showMoreFilters} onClick={() => setShowMoreFilters((open) => !open)}>
                {showMoreFilters ? 'Fewer filters' : 'More filters'}
              </button>
              <button className="mv-button mv-button-secondary" type="button" onClick={clearFilters}>
                Clear filters
              </button>
              {showMoreFilters && (
                <div className="mv-filters-more">
                  <label>Genre
                    <select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
                      <option>All</option>
                      {GENRE_OPTIONS.map((genre) => <option key={genre}>{genre}</option>)}
                    </select>
                  </label>
                  <label>Started in
                    <select value={startYearFilter} onChange={(event) => setStartYearFilter(event.target.value)}>
                      <option>All</option>
                      {entryYears.start.map((year) => <option key={year}>{year}</option>)}
                    </select>
                  </label>
                  <label>Finished in
                    <select value={finishYearFilter} onChange={(event) => setFinishYearFilter(event.target.value)}>
                      <option>All</option>
                      {entryYears.finish.map((year) => <option key={year}>{year}</option>)}
                    </select>
                  </label>
                </div>
              )}
            </div>
            {activeFilters.length > 0 && (
              <div className="mv-active-filters">
                {activeFilters.map(([label, value, remove]) => (
                  <button key={label} type="button" className="mv-filter-chip" onClick={remove}
                    aria-label={`Remove filter ${label}: ${value}`}>
                    <span>{label}:</span> {value} <b aria-hidden="true">×</b>
                  </button>
                ))}
              </div>
            )}
            {view === 'table' ? (
              visibleEntries.length > 0 && (
                <>
                  <div className="mv-desktop-table"><EntryTable entries={pageEntries} sortBy={sortBy} onSort={setSortBy}
                    onProgress={changeProgress} onEdit={openForm} onDelete={deleteEntry} /></div>
                  <div className="mv-mobile-list"><MobileTable entries={pageEntries} renderCard={renderCard}
                    onEdit={openForm} onProgress={changeProgress} columns={mobileColumns} /></div>
                </>
              )
            ) : (
            <PinGrid entries={pageEntries} renderCard={renderCard} onEdit={openForm} onProgress={changeProgress} />
            )}
            {visibleEntries.length > visibleLimit && (
              <button className="mv-button mv-button-secondary mv-load-more" type="button"
                onClick={() => setPageLimit({ key: libraryPageKey, limit: visibleLimit + 24 })}>
                Load more ({visibleEntries.length - visibleLimit} remaining)
              </button>
            )}
            {visibleEntries.length === 0 && <p className="mv-empty">No entries match these filters.</p>}
          </section>
        )}
      </main>

      {(isCreateOpen || editingEntry) && (
        <EntryForm key={editingEntry?.id || 'new-entry'} initialEntry={editingEntry}
          onSubmit={saveEntry} onBack={closeForm} popular={popularPills} />
      )}

      {statusChoice && (
        <StatusChoiceDialog
          message={statusChoice.message}
          cancelLabel={statusChoice.cancelLabel}
          onChoose={(status) => { statusChoice.onChoose(status); setStatusChoice(null) }}
          onCancel={() => { statusChoice.onCancel(); setStatusChoice(null) }}
        />
      )}
      {importNotice && <ImportDialog notice={importNotice} onClose={() => setImportNotice(null)}
        onConfirm={confirmImport} />}
    </div>
  )
}
