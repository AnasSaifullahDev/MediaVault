export function ActionIcon({ name }) {
  const icons = {
    calendar: '/Activity Calendar Icon.svg',
    sync: '/Sync Icon.png',
    light: '/Light Mode Icon.png',
    dark: '/Dark Mode Icon.png',
    export: '/Export Icon.png',
    import: '/Import Icon.png',
  }
  return <img className="mv-action-icon" src={icons[name]} alt="" />
}

export function ThemeToggle({ theme, onToggle, sidebar = false }) {
  return <div className={`mv-theme-toggle ${sidebar ? 'mv-theme-sidebar' : ''}`} role="group" aria-label="Color theme">
    {['light', 'dark'].map((mode) => {
      const active = theme === mode
      const label = mode === 'light' ? 'Light mode' : 'Dark mode'
      return <button type="button" key={mode} className={sidebar ? 'mv-nav-link' : 'mv-theme-option'}
        aria-label={label} aria-pressed={active} title={label} onClick={() => { if (!active) onToggle() }}>
        <ActionIcon name={mode} />
        {active && <span className={sidebar ? 'mv-nav-text' : ''}>{label}</span>}
      </button>
    })}
  </div>
}
