import { useId, useState } from 'react'
import { PinDialog } from './PinGrid.jsx'
import Poster from './Poster.jsx'
import { formatDate, formatProgress, GAUGE_SEGMENTS } from './model.js'

function MobileRow({ entry, columns, onOpen, onProgress }) {
  const descriptionId = useId()
  const has = (key) => columns.includes(key)
  const status = entry.status.toLowerCase().replaceAll(' ', '-')
  const color = GAUGE_SEGMENTS.find((segment) => segment.rating === entry.rating)?.color
  const current = entry.currentProgress ?? 0
  const percentage = entry.totalProgress > 0 ? Math.min(100, current / entry.totalProgress * 100) : null
  const dates = [
    ['started', 'Started', entry.startDate], ['finished', 'Finished', entry.finishDate],
    ['updated', 'Updated', (entry.updatedAt || entry.createdAt)?.slice(0, 10)],
  ].filter(([key]) => has(key))

  return <article className="mv-mobile-row">
    <button type="button" className="mv-mobile-row-open" aria-label={`Open ${entry.title}`} aria-describedby={descriptionId}
      onClick={(event) => onOpen(event.currentTarget)}>
      {has('cover') && <Poster key={entry.coverImage} url={entry.coverImage} title={entry.title}
        type={entry.type} className="mv-mobile-row-cover" />}
      <span className="mv-mobile-row-body" id={descriptionId}>
        <strong className="mv-mobile-row-title">{entry.title}</strong>
        {has('type') && <small className="mv-mobile-row-type">{entry.type}</small>}
        {(has('status') || has('rating')) && <span className="mv-mobile-row-badges">
          {has('status') && <span className={`mv-status status-${status}`}>{entry.status}</span>}
          {has('rating') && (color
            ? <span className="mv-status mv-rating-badge" style={{ '--rating-color': color }}>{entry.rating}</span>
            : <span className="mv-unrated-badge">Unrated</span>)}
        </span>}
        {has('progress') && <span className="mv-mobile-row-progress">
          <small>{formatProgress(entry)}</small>
          {percentage !== null && <span className="mv-progress-track">
            <span className={`mv-progress-fill fill-${status}`} style={{ width: `${percentage}%` }} />
          </span>}
        </span>}
        {has('genre') && <small className="mv-mobile-row-meta">Genre · {entry.genre?.join(', ') || '—'}</small>}
        {dates.map(([key, label, value]) => <small key={key} className="mv-mobile-row-meta">
          {label} · {value ? formatDate(value) : 'Not set'}
        </small>)}
      </span>
    </button>
    {has('progress') && entry.status === 'In Progress' &&
      <button type="button" className="pin-compact-add" aria-label={`Add one to ${entry.title}`}
        disabled={entry.totalProgress !== null && current >= entry.totalProgress}
        onClick={() => onProgress(entry.id, current + 1)}>+1</button>}
  </article>
}

export default function MobileTable({ entries, renderCard, onEdit, onProgress, columns }) {
  const [open, setOpen] = useState(null)
  const entry = open && entries.find((item) => item.id === open.id)
  function edit(_, item) {
    setOpen(null)
    onEdit(open.opener, item)
  }
  return <>
    <div className="mv-mobile-table-rows">
      {entries.map((item) => <MobileRow key={item.id} entry={item} columns={columns} onProgress={onProgress}
        onOpen={(opener) => setOpen({ id: item.id, opener })} />)}
    </div>
    {entry && <PinDialog onClose={() => setOpen(null)}>{renderCard(entry, edit)}</PinDialog>}
  </>
}
