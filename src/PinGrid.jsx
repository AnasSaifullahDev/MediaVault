import { useLayoutEffect, useRef, useState } from 'react'
import { formatProgress, GAUGE_SEGMENTS } from './model.js'
import './pin.css'

const ROW = 8 // must match grid-auto-rows in pin.css
const GAP = 16 // vertical space between pins

function Pin({ entry, onOpen, onProgress }) {
  const ref = useRef(null)
  const [span, setSpan] = useState(40)
  const [failed, setFailed] = useState(false)

  // Measure the pin, then tell the grid how many small rows it needs.
  // Runs again when the image loads or the column width changes.
  useLayoutEffect(() => {
    const node = ref.current
    const observer = new ResizeObserver(() => {
      setSpan(Math.ceil((node.offsetHeight + GAP) / ROW))
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const hasCover = entry.coverImage && !failed
  const current = entry.currentProgress ?? 0
  const progress = formatProgress(entry)
  const ratingColor = GAUGE_SEGMENTS.find((segment) => segment.rating === entry.rating)?.color

  return (
    <article className="pin" style={{ gridRowEnd: `span ${span}` }}>
      <div ref={ref}>
        <button type="button" className="pin-cover"
          aria-label={`Open ${entry.title}`} onClick={(e) => onOpen(e.currentTarget)}>
          <img
            className={hasCover ? '' : 'pin-empty'}
            src={hasCover ? entry.coverImage : '/media-vault-icon.svg'}
            alt=""
            onError={() => setFailed(true)}
          />
          <span className="pin-badges">
            <span className="pin-badge">{progress}</span>
            {ratingColor && (
              <span className="mv-status mv-rating-badge" style={{ '--rating-color': ratingColor }}>
                {entry.rating}
              </span>
            )}
          </span>
        </button>
        <div className="pin-caption">
          <h3>{entry.title}</h3>
          <small>{entry.type}, {entry.status}</small>
          {onProgress && entry.status === 'In Progress' && (
            <button type="button" className="pin-increment" aria-label={`Add one to ${entry.title}`}
              disabled={entry.totalProgress !== null && current >= entry.totalProgress}
              onClick={() => onProgress(entry.id, current + 1)}>+1 progress</button>
          )}
        </div>
      </div>
    </article>
  )
}

function PinDialog({ children, onClose }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className="pin-dialog" aria-label="Entry details"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClose={(e) => { if (!e.currentTarget.open) onClose() }}>
      <button type="button" className="mv-close pin-close" aria-label="Close" onClick={onClose}>×</button>
      {children}
    </dialog>
  )
}

export default function PinGrid({ entries, renderCard, onEdit, onProgress }) {
  const [open, setOpen] = useState(null) // { id, opener }
  const entry = open && entries.find((item) => item.id === open.id)

  // Close the details first, then open the edit form.
  function edit(_, item) {
    setOpen(null)
    onEdit(open.opener, item)
  }

  return (
    <>
      <div className="pin-grid">
        {entries.map((item) => (
          <Pin key={`${item.id}-${item.coverImage}`} entry={item} onProgress={onProgress}
            onOpen={(opener) => setOpen({ id: item.id, opener })} />
        ))}
      </div>
      {entry && (
        <PinDialog onClose={() => setOpen(null)}>
          {renderCard(entry, edit)}
        </PinDialog>
      )}
    </>
  )
}
