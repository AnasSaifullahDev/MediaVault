import { useState } from 'react'
import Poster from './Poster.jsx'
import { STATUSES, GAUGE_SEGMENTS, pluralUnit, formatProgress, formatDate, todayISO } from './model.js'
function CoverImage({ url, alt, className }) {
  return <Poster url={url} alt={alt} className={className} title={alt || ''} />
}

function EntryCard({ entry, onProgress, onStatus, onTotal, onDelete, onEdit }) {
  const [progressDate, setProgressDate] = useState(todayISO)
  const ratingColor = GAUGE_SEGMENTS.find((segment) => segment.rating === entry.rating)?.color
  const savedTotal = entry.totalProgress === null ? '' : String(entry.totalProgress)
  const [totalDraft, setTotalDraft] = useState({ savedTotal, value: savedTotal })
  if (totalDraft.savedTotal !== savedTotal) {
    setTotalDraft({ savedTotal, value: savedTotal })
  }
  const totalInput = totalDraft.value

  const percentage = entry.totalProgress > 0
    ? Math.min(100, Math.round(((entry.currentProgress ?? 0) / entry.totalProgress) * 100))
    : null
  const lockedCompleted = entry.status === 'Completed' &&
    entry.totalProgress !== null &&
    entry.currentProgress !== entry.totalProgress

  return (
    <article className="mv-card">
        <CoverImage key={entry.coverImage} className="mv-cover"
        url={entry.coverImage} alt={`${entry.title} cover`} />
      <div className="mv-card-content">
        <div className="mv-card-heading">
          <div>
            <span className="mv-eyebrow">{entry.type}</span>
            <h3>{entry.title}</h3>
          </div>
          <span className={`mv-status status-${entry.status.toLowerCase().replaceAll(' ', '-')}`}>
            {entry.status}
          </span>
        </div>

        {entry.description && <p className="mv-description">{entry.description}</p>}
        {entry.genre?.length > 0 && (
          <div className="mv-genre-list">
            {entry.genre.map((genre) => (
              <span key={genre} className="mv-muted">
                {genre}
              </span>
            ))}
          </div>
        )}
        <div className="mv-date-details">
          <p><strong>Start Date:</strong> {entry.startDate ? formatDate(entry.startDate) : 'Not set'}</p>
          <p><strong>Finish Date:</strong> {entry.finishDate ? formatDate(entry.finishDate) : 'Not set'}</p>
        </div>

        <div className="mv-progress-line">
          <div className="mv-progress-details">
            <strong>{formatProgress(entry)}</strong>
            {ratingColor && (
              <span className="mv-status mv-rating-badge" style={{ '--rating-color': ratingColor }}>
                {entry.rating}
              </span>
            )}
          </div>
          {percentage !== null && <span>{percentage}%</span>}
        </div>
        {percentage !== null && (
          <div className="mv-progress-track" role="progressbar"
            aria-label={`${entry.title} completion`}
            aria-valuemin="0" aria-valuemax="100" aria-valuenow={percentage}>
            <div className={`mv-progress-fill fill-${entry.status.toLowerCase().replaceAll(' ', '-')}`}
              style={{ width: `${percentage}%` }} />
          </div>
        )}

        <div className="mv-card-controls">
          <label>
            Status
            <select value={entry.status} onChange={(event) => onStatus(entry.id, event.target.value)}>
              {STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        </div>

        <div className="mv-progress-editor">
          <label>
            Total {pluralUnit(entry.progressUnit || 'Unit')} (blank = unknown)
            <input
              type="number" min="1" step="1" value={totalInput}
              onChange={(event) => setTotalDraft({ savedTotal, value: event.target.value })}
            />
          </label>
          <button className="mv-button mv-button-secondary" type="button"
            onClick={() => {
              const value = totalInput.trim() === '' ? null : Number(totalInput)
              const accepted = onTotal(entry.id, value)
              if (!accepted) setTotalDraft({ savedTotal, value: savedTotal })
            }}>
            Save total
          </button>
        </div>

        <label className="mv-quick-date">Progress date (optional)
          <input type="date" max={todayISO()} value={progressDate}
            onChange={(event) => setProgressDate(event.target.value)} />
          <small>Blank uses your device's current date for +1.</small>
        </label>
        <div className="mv-actions">
          <button className="mv-button mv-button-secondary" type="button"
            disabled={entry.currentProgress === null || entry.currentProgress <= 0 || lockedCompleted}
            onClick={() => onProgress(entry.id, (entry.currentProgress ?? 0) - 1)}>
            −1
          </button>
          <button className="mv-button" type="button"
            disabled={lockedCompleted || (entry.totalProgress !== null &&
              (entry.currentProgress ?? 0) >= entry.totalProgress)}
            onClick={() => onProgress(entry.id, (entry.currentProgress ?? 0) + 1, progressDate)}>
            +1
          </button>
          <button className="mv-button mv-button-secondary" type="button"
            onClick={(event) => onEdit(event.currentTarget, entry)}>
            Edit
          </button>
          <button className="mv-button mv-button-danger" type="button" onClick={() => onDelete(entry.id)}>
            Delete
          </button>
        </div>
        {lockedCompleted && (
          <p className="mv-note">This entry remains Completed and progress is locked until you select a new status.</p>
        )}
      </div>
    </article>
  )
}


export { EntryCard, CoverImage }
