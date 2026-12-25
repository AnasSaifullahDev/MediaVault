import { useLayoutEffect, useRef } from 'react'
import { TYPE_OPTIONS, STATUSES, RATINGS, GENRE_OPTIONS } from './model.js'

const ICONS = {
  home: 'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
  library: 'M4 5h4v15H4zM10 5h4v15h-4zM16 6l4-1 3 14-4 1z',
  add: 'M12 5v14M5 12h14',
  stats: 'M4 20h16M7 16V9m5 7V4m5 12v-5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}

function NavIcon({ name }) {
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
  theme, onToggleTheme, onExport, onImport }) {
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
      <div className="mv-more-actions">
        <button type="button" onClick={() => navigate('sync')}>Sync</button>
        <button type="button" onClick={onToggleTheme}>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
        <button type="button" onClick={onExport}>Export backup</button>
        <button type="button" onClick={() => input.current?.click()}>Import backup</button>
      </div>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(event) => {
      const file = event.target.files?.[0]
      if (file) { setMoreOpen(false); onImport(file) }
      event.target.value = ''
      }} />
    </MobileSheet>}
  </div>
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
