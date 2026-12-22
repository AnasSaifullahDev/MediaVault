import { useMemo } from 'react'
import { todayISO, pluralUnit } from './model.js'

function ThisMonth({ entries }) {
  const month = todayISO().slice(0, 7)
  const monthName = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  const { started, finished, units } = useMemo(() => {
    const inMonth = (date) => typeof date === 'string' && date.slice(0, 7) === month
    const perUnit = new Map()
    entries.forEach((entry) => {
      Object.entries(entry.activity?.[month] || {}).forEach(([unit, done]) => {
        if (done > 0) perUnit.set(unit, (perUnit.get(unit) || 0) + done)
      })
    })
    return {
      started: entries.filter((entry) => inMonth(entry.startDate)).length,
      finished: entries.filter((entry) => inMonth(entry.finishDate)).length,
      units: [...perUnit].sort((a, b) => b[1] - a[1]),
    }
  }, [entries, month])

  const largest = units.length ? units[0][1] : 0

  return (
    <section className="mv-section">
      <h2>This month <span className="mv-month-name">{monthName}</span></h2>
      <div className="mv-panel mv-month">
        <div className="mv-month-tiles">
          <div><span>Started</span><strong>{started}</strong></div>
          <div><span>Finished</span><strong>{finished}</strong></div>
        </div>
        <div className="mv-month-units">
          <p className="mv-month-label">WATCHED &amp; READ</p>
          {units.length === 0 ? (
            <p className="mv-month-empty">Nothing yet. Press +1 on a card and it will show here.</p>
          ) : units.map(([unit, count]) => (
            <div key={unit} className="mv-month-row">
              <span className="mv-month-row-name">{pluralUnit(unit)}</span>
              <span className="mv-gauge-bar"><span style={{ width: `${(count / largest) * 100}%` }} /></span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
      </div>
      <p className="mv-pie-note">
        Started and Finished use each card&apos;s Start and Finish Date. Episodes, chapters and pages
        are counted from progress you add this month.
      </p>
    </section>
  )
}

export default ThisMonth
