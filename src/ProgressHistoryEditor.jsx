import { useState } from 'react'
import { historyCount } from './progressHistory.js'
import { todayISO } from './model.js'

export default function ProgressHistoryEditor({ rows, unit, onChange }) {
  const [expanded, setExpanded] = useState(false)
  const count = historyCount(rows)
  function update(index, patch) {
    onChange(rows.map((row, i) => i === index ? { ...row, ...patch } : row))
  }
  function split() {
    if (count > 500) return
    onChange(rows.flatMap((row) => Array.from({ length: row.count }, () => ({ ...row, count: 1 }))))
  }
  function addGroup() {
    const index = rows.findIndex((row) => !row.date && row.count > 1)
    const source = index >= 0 ? index : rows.findIndex((row) => row.count > 1)
    if (source >= 0) {
      onChange([...rows.map((row, i) => i === source ? { ...row, count: row.count - 1 } : row),
        { date: '', count: 1, unit: rows[source].unit }])
    } else {
      onChange([...rows, { date: '', count: 1, unit }])
    }
  }
  return <details className="mv-history-editor" open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)}>
    <summary>Progress dates (optional) · {count} {unit}{count === 1 ? '' : 's'}</summary>
    <p>Enter the date each unit was finished. Blank dates are excluded from Activity. Split groups to enter individual dates.</p>
    {rows.map((row, index) => <div className="mv-history-row" key={index}>
      <label>Count<input type="number" min="1" step="1" value={row.count}
        aria-label={`Progress group ${index + 1} count`} onChange={(event) => {
          const value = Number(event.target.value)
          if (Number.isInteger(value) && value > 0) update(index, { count: value })
        }} /></label>
      <label>Finished on<input type="date" max={todayISO()} value={row.date.length === 10 ? row.date : ''}
        aria-label={`Progress group ${index + 1} date`} onChange={(event) => update(index, { date: event.target.value })} />
        {row.date.length === 7 && <small>Previously recorded month {row.date}</small>}
      </label>
      <button type="button" className="mv-button mv-button-secondary"
        onClick={() => onChange(rows.filter((_, i) => i !== index))}>Remove</button>
    </div>)}
    <div className="mv-history-actions">
      <button type="button" className="mv-button mv-button-secondary" onClick={addGroup}>Add date group</button>
      {rows.some((row) => row.count > 1) && count <= 500 &&
        <button type="button" className="mv-button mv-button-secondary" onClick={split}>Split into individual dates</button>}
    </div>
  </details>
}
