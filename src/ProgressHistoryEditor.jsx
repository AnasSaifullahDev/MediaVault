import { useState } from 'react'
import { historyCount, numberedHistory } from './progressHistory.js'
import { todayISO } from './model.js'

export default function ProgressHistoryEditor({ rows, unit, onChange }) {
  const [expanded, setExpanded] = useState(false)
  const [splitPoints, setSplitPoints] = useState({})
  const groups = numberedHistory(rows)
  const count = historyCount(rows)
  function update(index, patch) {
    onChange(groups.map((row, i) => i === index ? { ...row, ...patch } : row))
  }
  function changeNumber(index, field, value) {
    const number = Number(value)
    if (!Number.isInteger(number) || number < 1) return
    const row = groups[index]
    const start = field === 'start' ? number : row.start
    const end = field === 'end' ? number : row.start === row.end ? number : Math.max(number, row.end)
    if (end < start) return
    update(index, { start, end, count: end - start + 1 })
  }
  function addGroup() {
    const start = Math.max(0, ...groups.map((row) => row.end)) + 1
    onChange([...groups, { start, end: start, date: '', count: 1, unit }])
  }
  function splitGroup(index, point) {
    const row = groups[index]
    if (!Number.isInteger(point) || point < row.start || point >= row.end) return
    onChange([...groups.slice(0, index),
      { ...row, end: point, count: point - row.start + 1 },
      { ...row, start: point + 1, count: row.end - point, date: '' },
      ...groups.slice(index + 1)])
    setSplitPoints({})
  }
  return <details className="mv-history-editor" open={expanded} onToggle={(event) => setExpanded(event.currentTarget.open)}>
    <summary>Progress dates (optional) · {count} {unit}{count === 1 ? '' : 's'}</summary>
    <p>Enter a single number or enable a range for units finished on the same day. Leave the date blank if you do not remember it.</p>
    {groups.map((row, index) => <div className="mv-history-row" key={index}>
      <label>{unit} number<input type="number" min="1" step="1" value={row.start}
        aria-label={`Progress group ${index + 1} start`} onChange={(event) => changeNumber(index, 'start', event.target.value)} /></label>
      <label className="mv-range-toggle"><input type="checkbox" checked={row.end !== row.start}
        onChange={(event) => update(index, { end: event.target.checked ? row.start + 1 : row.start,
          count: event.target.checked ? 2 : 1 })} /> Range</label>
      {row.end !== row.start && <label>Through<input type="number" min={row.start} step="1" value={row.end}
        aria-label={`Progress group ${index + 1} end`} onChange={(event) => changeNumber(index, 'end', event.target.value)} /></label>}
      <label>Finished on<input type="date" max={todayISO()} value={row.date.length === 10 ? row.date : ''}
        aria-label={`Progress group ${index + 1} date`} onChange={(event) => update(index, { date: event.target.value })} />
        {row.date.length === 7 && <small>Previously recorded month {row.date}</small>}
      </label>
      <button type="button" className="mv-button mv-button-secondary"
        onClick={() => onChange(groups.filter((_, i) => i !== index))}>Remove</button>
      {row.end > row.start && <div className="mv-history-split">
        <label>Split after<input type="number" min={row.start} max={row.end - 1}
          value={splitPoints[index] ?? Math.floor((row.start + row.end) / 2)}
          onChange={(event) => setSplitPoints({ ...splitPoints, [index]: event.target.value })} /></label>
        <button type="button" className="mv-button mv-button-secondary"
          onClick={() => splitGroup(index, Number(splitPoints[index] ?? Math.floor((row.start + row.end) / 2)))}>Split range</button>
      </div>}
    </div>)}
    <div className="mv-history-actions">
      <button type="button" className="mv-button mv-button-secondary" onClick={addGroup}>Add date group</button>
      {count <= 500 && groups.some((row) => row.end > row.start) &&
        <button type="button" className="mv-button mv-button-secondary" onClick={() => onChange(
          groups.flatMap((row) => Array.from({ length: row.count }, (_, i) =>
            ({ ...row, start: row.start + i, end: row.start + i, count: 1 })))
        )}>Split into individual dates</button>}
    </div>
  </details>
}
