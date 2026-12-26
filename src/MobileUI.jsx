import { useLayoutEffect, useRef } from 'react'
import { TYPE_OPTIONS, STATUSES, RATINGS, GENRE_OPTIONS } from './model.js'
import { MOBILE_COLUMNS, DEFAULT_MOBILE_COLUMNS } from './mobilePreferences.js'
import { ActionIcon, ThemeToggle } from './NavTools.jsx'

const ICONS = {
  add: 'M12 5v14M5 12h14',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}
const DESKTOP_ICONS = { home: '/Home Icon.png', library: '/Entries Icon.png', stats: '/Statistics Icon.png' }

function NavIcon({ name }) {
  if (DESKTOP_ICONS[name]) return <img className="mv-bottom-icon" src={DESKTOP_ICONS[name]} alt="" />
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
}

export function MobileSheet({ title, onClose, children }) {
  const ref = useRef(null)
  const closeRef = useRef(onClose)
  useLayoutEffect(() => { closeRef.current = onClose }, [onClose])
  useLayoutEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    dialog.showModal()
    const desktop = window.matchMedia('(min-width: 721px)')
    const closeOnDesktop = () => { if (desktop.matches) closeRef.current() }
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])
  return <dialog ref={ref} className="mv-mobile-sheet" aria-label={title}
    onCancel={(event) => { event.preventDefault(); closeRef.current() }}
    onClick={(event) => { if (event.target === event.currentTarget) closeRef.current() }}>
    <div className="mv-sheet-inner">
      <div className="mv-sheet-heading"><h2>{title}</h2>
        <button type="button" className="mv-sheet-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
      {children}
    </div>
  </dialog>
}

export function MobileNavigation({ page, setPage, onCreate, moreOpen, setMoreOpen,
  theme, onToggleTheme, onExport, onImport, preferences, setPreferences, columns, setColumns }) {
  const input = useRef(null)
  const links = [['dashboard', 'home', 'Home'], ['entries', 'library', 'Library'],
    ['statistics', 'stats', 'Stats']]
  const navigate = (next) => { setPage(next); setMoreOpen(false) }
  return <div className="mv-mobile-navigation">
    <nav className="mv-bottom-nav" aria-label="Main navigation">
      {links.slice(0, 2).map(([id, icon, label]) => <button key={id} type="button"
        aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>
        <NavIcon name={icon} /><span>{label}</span>
      </button>)}
      <button type="button" className="mv-bottom-create" onClick={onCreate}>
        <NavIcon name="add" /><span>Add</span>
      </button>
      <button type="button" aria-current={page === 'statistics' ? 'page' : undefined}
        onClick={() => navigate('statistics')}><NavIcon name="stats" /><span>Stats</span></button>
      <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>
        <NavIcon name="more" /><span>More</span>
      </button>
    </nav>
    {moreOpen && <MobileSheet title="More" onClose={() => setMoreOpen(false)}>
      <div className="mv-mobile-preferences">
        <label>View buttons<select value={preferences.buttons}
          onChange={(event) => setPreferences({ ...preferences, buttons: event.target.value })}>
          <option value="icons">Icons and text</option><option value="text">Text only</option>
        </select></label>
        <label>Currently<select value={preferences.current}
          onChange={(event) => setPreferences({ ...preferences, current: event.target.value })}>
          <option value="cards">Cards</option><option value="table">Table</option>
        </select></label>
        <label>Recently updated<select value={preferences.recent}
          onChange={(event) => setPreferences({ ...preferences, recent: event.target.value })}>
          <option value="cards">Cards</option><option value="table">Table</option>
        </select></label>
      </div>
      <details className="mv-more-columns"><summary>Table columns</summary>
        <MobileColumnOptions columns={columns} setColumns={setColumns} />
      </details>
      <div className="mv-more-actions">
        <button type="button" onClick={() => navigate('calendar')}><ActionIcon name="calendar" />Activity Calendar</button>
        <button type="button" onClick={() => navigate('sync')}><ActionIcon name="sync" />Sync</button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <button type="button" onClick={onExport}><ActionIcon name="export" />Export backup</button>
        <button type="button" onClick={() => input.current?.click()}><ActionIcon name="import" />Import backup</button>
      </div>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(event) => {
      const file = event.target.files?.[0]
      if (file) { setMoreOpen(false); onImport(file) }
      event.target.value = ''
      }} />
    </MobileSheet>}
  </div>
}

export function MobileViewToggle({ view, onView, buttons }) {
  return <div className="mv-mobile-view-toggle" role="group" aria-label="Library view">
    {[['cards', 'Cards', '/Cards View Icon.png'], ['table', 'Table', '/Table View Icon.png']].map(([value, label, icon]) =>
      <button type="button" key={value} aria-pressed={view === value} onClick={() => onView(value)}>
        {buttons === 'icons' && <img src={icon} alt="" />}<span>{label}</span>
      </button>)}
  </div>
}

function MobileColumnOptions({ columns, setColumns }) {
  return <div className="mv-mobile-column-options">
    <label><input type="checkbox" checked disabled />Name <small>Required</small></label>
    {MOBILE_COLUMNS.map(([key, label]) => <label key={key}>
      <input type="checkbox" checked={columns.includes(key)} onChange={(event) => setColumns(event.target.checked
        ? [...columns, key] : columns.filter((column) => column !== key))} />{label}
    </label>)}
    <button type="button" className="mv-button mv-button-secondary" onClick={() => setColumns(DEFAULT_MOBILE_COLUMNS)}>Reset</button>
  </div>
}

export function MobileColumnsSheet({ columns, setColumns, onClose }) {
  return <MobileSheet title="Table columns" onClose={onClose}>
    <MobileColumnOptions columns={columns} setColumns={setColumns} />
    <div className="mv-sheet-actions"><button type="button" className="mv-button" onClick={onClose}>Done</button></div>
  </MobileSheet>
}

export function LibraryFilterSheet({ filters, onClose, onClear, years, sortOptions }) {
  const fields = [
    ['Type', filters.type, filters.setType, TYPE_OPTIONS],
    ['Status', filters.status, filters.setStatus, STATUSES],
    ['Rating', filters.rating, filters.setRating, ['Unrated', ...RATINGS]],
    ['Genre', filters.genre, filters.setGenre, GENRE_OPTIONS],
    ['Started in', filters.start, filters.setStart, years.start],
    ['Finished in', filters.finish, filters.setFinish, years.finish],
  ]
  return <MobileSheet title="Filter library" onClose={onClose}>
    <div className="mv-sheet-fields">
      {fields.map(([label, value, setValue, options]) => <label key={label}>{label}
        <select value={value} onChange={(event) => setValue(event.target.value)}>
          <option>All</option>{options.map((option) => <option key={option}>{option}</option>)}
        </select>
      </label>)}
      <label>Sort by<select value={filters.sort} onChange={(event) => filters.setSort(event.target.value)}>
        {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
    </div>
    <div className="mv-sheet-actions">
      <button type="button" className="mv-button mv-button-secondary" onClick={onClear}>Clear filters</button>
      <button type="button" className="mv-button" onClick={onClose}>Show results</button>
    </div>
  </MobileSheet>
}
