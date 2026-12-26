import { useState } from 'react'
import { dateKey } from './activityPeriods.js'
import { calendarRecords } from './calendarActivity.js'
import { GAUGE_SEGMENTS, pluralUnit } from './model.js'
import Poster from './Poster.jsx'

export default function ActivityCalendar({ entries }) {
  const today = dateKey(new Date())
  const [selected, setSelected] = useState(today)
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const year = month.getFullYear()
  const index = month.getMonth()
  const offset = month.getDay()
  const length = new Date(year, index + 1, 0).getDate()
  const records = calendarRecords(entries, selected)
  function move(delta) {
    const next = new Date(year, index + delta, 1)
    const day = Math.min(Number(selected.slice(-2)), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate())
    setMonth(next)
    setSelected(dateKey(new Date(next.getFullYear(), next.getMonth(), day)))
  }
  function goToday() {
    const now = new Date()
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1))
    setSelected(dateKey(now))
  }
  const format = (date, options) => date.toLocaleDateString(undefined, options)
  return <section className="mv-section mv-calendar">
    <div className="mv-panel mv-calendar-panel">
      <div className="mv-calendar-toolbar">
        <button type="button" className="mv-button mv-button-secondary" onClick={() => move(-1)} aria-label="Previous month">‹</button>
        <strong aria-live="polite">{format(month, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" className="mv-button mv-button-secondary" onClick={() => move(1)} aria-label="Next month">›</button>
        <button type="button" className="mv-button mv-button-secondary" onClick={goToday}>Today</button>
      </div>
      <div className="mv-calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => <span className="mv-calendar-weekday" key={name}>{name}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`empty-${i}`} />)}
        {Array.from({ length }, (_, i) => {
          const day = dateKey(new Date(year, index, i + 1))
          const dayRecords = calendarRecords(entries, day)
          const count = dayRecords.reduce((sum, record) => sum + record.rows.reduce((n, row) => n + row.count, 0), 0)
          const eventCount = dayRecords.filter((record) => record.events.length).length
          return <button type="button" key={day} className={`mv-calendar-day ${selected === day ? 'selected' : ''} ${day === today ? 'today' : ''}`}
            aria-pressed={selected === day} aria-label={`${day}, ${count} units, ${eventCount} start or finish entries`} onClick={() => setSelected(day)}>
            <span>{i + 1}</span>{count > 0 ? <small>{count}</small> : eventCount > 0 && <small>•</small>}
          </button>
        })}
      </div>
    </div>
    <div className="mv-panel mv-calendar-details" aria-live="polite">
      <h3>{format(new Date(selected + 'T12:00:00'), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h3>
      {records.length === 0 ? <p className="mv-muted">No activity recorded for this day.</p> : records.map((record) => {
        const { entry } = record
        const color = GAUGE_SEGMENTS.find((segment) => segment.rating === entry.rating)?.color
        return <div className="mv-calendar-record" key={record.id}>
          <Poster url={entry.coverImage} title={entry.title} type={entry.type} className="mv-calendar-cover" />
          <div className="mv-calendar-record-info">
          <strong>{record.title}</strong>
          <div className="mv-calendar-badges">
            <span className={`mv-status status-${entry.status.toLowerCase().replaceAll(' ', '-')}`}>{entry.status}</span>
            {color && <span className="mv-status mv-rating-badge" style={{ '--rating-color': color }}>{entry.rating}</span>}
          </div>
          {record.events.length > 0 && <p>{record.events.join(' · ')}</p>}
          {record.rows.map((row, i) => <p key={i}>{row.start && row.end
            ? `${row.unit === 'Chapter' ? row.unit : pluralUnit(row.unit, row.count)} ${row.start === row.end ? row.start : `${row.start} TO ${row.end}`}`
            : `${row.count} ${pluralUnit(row.unit, row.count)}`}</p>)}
          </div>
        </div>
      })}
    </div>
    <p className="mv-pie-note">Saved progress ranges appear on their recorded dates for every status. Completed entries also show their finish date.</p>
  </section>
}
