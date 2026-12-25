import { useLayoutEffect, useRef } from 'react'
const RESUME_STATUSES = ['In Progress', 'On Hold', 'Dropped']

// Asks the user to pick In Progress, On Hold or Dropped for a Completed
// entry. Like the entry form, it does not close on outside click or Escape.
// Keeps Tab / Shift+Tab inside a dialog (same handling as the entry form).
function keepTabInside(event) {
  if (event.key !== 'Tab') return
  const controls = [...event.currentTarget.querySelectorAll('button, input, select, textarea')]
    .filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length)
  const first = controls[0]
  const last = controls.at(-1)
  if (!first) return
  if (!controls.includes(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  }
}

function StatusChoiceDialog({ message, cancelLabel, onChoose, onCancel }) {
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const opener = document.activeElement
    dialog.showModal()
    cancelRef.current.focus()
    return () => {
      dialog.close()
      // Give focus back to the button that opened the popup (e.g. +1).
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  return (
    <dialog ref={dialogRef} className="mv-modal-backdrop mv-entry-dialog"
      aria-labelledby="status-choice-title" aria-describedby="status-choice-message"
      onCancel={(event) => event.preventDefault()} onKeyDown={keepTabInside}>
      <section className="mv-modal mv-choice-modal" role="alertdialog">
        <h2 id="status-choice-title">Choose a new status</h2>
        <p id="status-choice-message" className="mv-muted">{message}</p>
        <div className="mv-choice-actions">
          {RESUME_STATUSES.map((status) => (
            <button key={status} className="mv-button" type="button" onClick={() => onChoose(status)}>
              {status}
            </button>
          ))}
        </div>
        <button ref={cancelRef} className="mv-button mv-button-secondary mv-choice-cancel" type="button"
          onClick={onCancel}>
          {cancelLabel}
        </button>
      </section>
    </dialog>
  )
}

function Sidebar({ page, setPage, collapsed, onToggle, theme, onToggleTheme, onExport, onImport, view, onView }) {
  const importInput = useRef(null)
  const links = [
    ['dashboard', '/Home Icon.png', 'Dashboard'],
    ['entries', '/Entries Icon.png', 'All Entries'],
    ['statistics', '/Statistics Icon.png', 'Statistics'],
    ['sync', '/Sync Icon.png', 'Sync'],
  ]

  return (
    <aside className="mv-sidebar">
      <button
        className="mv-brand-mark"
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <img src="/media-vault-icon.svg" alt="" />
      </button>

      <p className="mv-sidebar-label">WORKSPACE</p>

      <nav>
        {links.map(([id, icon, label]) => (
          <button
            key={id}
            className={`mv-nav-link ${page === id ? 'active' : ''}`}
            onClick={() => setPage(id)}
            title={collapsed ? label : ''}
          >
            {icon ? <img src={icon} alt="" className="mv-nav-icon" /> : (
              <svg className="mv-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d={id === 'sync'
                  ? 'M20 7v5h-5M4 17v-5h5M5 9a8 8 0 0 1 14-2l1 5M4 12l1 5a8 8 0 0 0 14-2'
                  : 'M4 20h16M7 16V9m5 7V4m5 12v-5'} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
            <span className="mv-nav-text">{label}</span>
          </button>
        ))}
      </nav>

      <p className="mv-sidebar-label mv-sidebar-label-spaced">VIEW</p>
      <div className="mv-sidebar-tools mv-sidebar-view" role="group" aria-label="Entries view">
        {[['cards', '/Cards View Icon.png', 'Cards'], ['table', '/Table View Icon.png', 'Table']].map(([value, icon, label]) => (
          <button key={value} type="button" aria-pressed={view === value} aria-label={`${label} view`}
            className={`mv-nav-link ${page === 'entries' && view === value ? 'active' : ''}`}
            onClick={() => onView(value)}
            title={collapsed ? `${label} view` : `Show All Entries as ${label.toLowerCase()}`}>
            <img src={icon} alt="" className="mv-nav-icon" />
            <span className="mv-nav-text">{label}</span>
          </button>
        ))}
      </div>

      <p className="mv-sidebar-label mv-sidebar-label-spaced">SETTINGS</p>
      <div className="mv-sidebar-tools">
        <button className="mv-nav-link" type="button" onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          title={collapsed ? (theme === 'dark' ? 'Light mode' : 'Dark mode') : ''}>
          <img src={theme === 'dark' ? '/Light Mode Icon.png' : '/Dark Mode Icon.png'} alt="" className="mv-nav-icon" />
          <span className="mv-nav-text">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <button className="mv-nav-link" type="button" onClick={onExport} aria-label="Export backup"
          title={collapsed ? 'Export backup' : 'Download all entries as a backup file'}>
          <img src="/Export Icon.png" alt="" className="mv-nav-icon" />
          <span className="mv-nav-text">Export backup</span>
        </button>
        <button className="mv-nav-link" type="button" onClick={() => importInput.current?.click()}
          aria-label="Import backup"
          title={collapsed ? 'Import backup' : 'Load entries from a backup file'}>
          <img src="/Import Icon.png" alt="" className="mv-nav-icon" />
          <span className="mv-nav-text">Import backup</span>
        </button>
        <input ref={importInput} type="file" accept="application/json,.json" hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onImport(file)
            event.target.value = ''
          }} />
      </div>

      <div className="mv-sidebar-footer">Media Vault</div>
    </aside>
  )
}


export { StatusChoiceDialog, Sidebar }
