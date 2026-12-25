import { useState } from 'react'
import { CoverImage } from './EntryCard.jsx'
import { formatDate, formatProgress, GAUGE_SEGMENTS } from './model.js'

const COLUMN_KEY = 'mediaVaultTableColumns'
const COLUMNS = [
  ['number', '#'], ['cover', 'Cover'], ['title', 'Title'], ['type', 'Type'],
  ['status', 'Status'], ['progress', 'Progress'], ['rating', 'Rating'],
  ['genre', 'Genre'], ['started', 'Started'], ['finished', 'Finished'],
  ['updated', 'Updated'], ['actions', 'Actions'],
]
const REQUIRED = new Set(['title', 'actions'])
const SORTS = { title: 'title', rating: 'rating', updated: 'updated' }

function loadColumns() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLUMN_KEY))
    return Array.isArray(saved) ? saved : COLUMNS.map(([key]) => key)
  } catch {
    return COLUMNS.map(([key]) => key)
  }
}

export default function EntryTable({ entries, sortBy, onSort, onProgress, onEdit, onDelete }) {
  const [columns, setColumns] = useState(loadColumns)
  function updateColumns(next) {
    setColumns(next)
    try { localStorage.setItem(COLUMN_KEY, JSON.stringify(next)) } catch { /* Keep this session's selection. */ }
  }
  const visible = COLUMNS.filter(([key]) => REQUIRED.has(key) || columns.includes(key))
  const date = (value) => value ? formatDate(value) : '—'

  function cell(key, entry, index) {
    const statusSlug = entry.status.toLowerCase().replaceAll(' ', '-')
    const current = entry.currentProgress ?? 0
    const percentage = entry.totalProgress > 0 ? Math.min(100, Math.round(current / entry.totalProgress * 100)) : null
    const locked = entry.status === 'Completed' && entry.totalProgress !== null && current !== entry.totalProgress
    const unit = entry.progressUnit || 'Unit'
    const color = GAUGE_SEGMENTS.find((segment) => segment.rating === entry.rating)?.color
    switch (key) {
      case 'number': return index + 1
      case 'cover': return <CoverImage key={entry.coverImage} className="mv-table-thumb" url={entry.coverImage} alt={`${entry.title} cover`} />
      case 'title': return <strong className="mv-table-name">{entry.title}</strong>
      case 'type': return entry.type
      case 'status': return <span className={`mv-status status-${statusSlug}`}>{entry.status}</span>
      case 'rating': return color
        ? <span className="mv-status mv-rating-badge" style={{ '--rating-color': color }}>{entry.rating}</span>
        : <span className="mv-table-empty">Unrated</span>
      case 'progress': return <div className="mv-table-progress">
        <span>{formatProgress(entry)}{percentage !== null && ` · ${percentage}%`}</span>
        {percentage !== null && <span className="mv-progress-track">
          <span className={`mv-progress-fill fill-${statusSlug}`} style={{ width: `${percentage}%` }} />
        </span>}
        <span className="mv-table-steps">
          <button className="mv-button mv-button-secondary" type="button" aria-label={`Remove 1 ${unit} from ${entry.title}`}
            disabled={entry.currentProgress === null || current <= 0 || locked}
            onClick={() => onProgress(entry.id, current - 1)}>−1</button>
          <button className="mv-button" type="button" aria-label={`Add 1 ${unit} to ${entry.title}`}
            disabled={locked || (entry.totalProgress !== null && current >= entry.totalProgress)}
            onClick={() => onProgress(entry.id, current + 1)}>+1</button>
        </span>
      </div>
      case 'genre': return entry.genre?.length ? entry.genre.join(', ') : '—'
      case 'started': return date(entry.startDate)
      case 'finished': return date(entry.finishDate)
      case 'updated': return date((entry.updatedAt || entry.createdAt)?.slice(0, 10))
      case 'actions': return <div className="mv-table-actions">
        <button className="mv-button mv-button-secondary" type="button" onClick={(event) => onEdit(event.currentTarget, entry)}>Edit</button>
        <button className="mv-button mv-button-danger" type="button" onClick={() => onDelete(entry.id)}>Delete</button>
      </div>
      default: return null
    }
  }

  return <div className="mv-table-section">
    <div className="mv-table-toolbar">
      <details className="mv-column-picker">
        <summary>Columns</summary>
        <div className="mv-column-options">
          <strong>Visible columns</strong>
          {COLUMNS.map(([key, label]) => <label key={key}>
            <input type="checkbox" checked={REQUIRED.has(key) || columns.includes(key)} disabled={REQUIRED.has(key)}
              onChange={(event) => updateColumns(event.target.checked ? [...columns, key] : columns.filter((item) => item !== key))} />
            {label}{REQUIRED.has(key) && <small>Required</small>}
          </label>)}
          <button type="button" className="mv-button mv-button-secondary" onClick={() => updateColumns(COLUMNS.map(([key]) => key))}>Reset</button>
        </div>
      </details>
    </div>
    <div className="mv-table-wrap">
      <table className="mv-table">
        <thead><tr>{visible.map(([key, label]) => {
          const sort = SORTS[key]
          const active = sort && sortBy === sort
          return <th key={key} scope="col" className={`mv-column-${key}`}
            aria-sort={active ? (key === 'title' ? 'ascending' : 'descending') : undefined}>
            {sort ? <button type="button" className={`mv-th-sort ${active ? 'active' : ''}`}
              onClick={() => onSort(sort)}>{label}{active && <span aria-hidden="true"> ▾</span>}</button>
              : key === 'cover' || key === 'actions' ? <span className="mv-visually-hidden">{label}</span> : label}
          </th>
        })}</tr></thead>
        <tbody>{entries.map((entry, index) => <tr key={entry.id}>
          {visible.map(([key]) => <td key={key} className={`mv-column-${key}`}>{cell(key, entry, index)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </div>
}
