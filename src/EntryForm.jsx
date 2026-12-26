import { DEFAULT_GENRE_PILLS, GAUGE_SEGMENTS } from './model.js'
import { CoverImage } from './EntryCard.jsx'
import ProgressHistoryEditor from './ProgressHistoryEditor.jsx'
import { historyFor, historyCount, numberedHistory, resizeHistory } from './progressHistory.js'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { TYPE_OPTIONS, GENRE_OPTIONS, PROGRESS_UNITS, STATUSES, pluralUnit, parseDateInput, isFinishBeforeStart, todayISO } from './model.js'
import { MAX_SAVED_COVER_CHARS, compressCover, lookupSourceFor, LOOKUP_SOURCE_NAMES, searchLookup } from './lookup.js'
const PILL_SEARCH_LIMIT = 12

// Search-and-pick pills for Genre. Picked names show as removable pills,
// a few popular ones are offered by default, the rest appear when you search.
function PillPicker({ label, options, selected, popular, onToggle }) {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [visibleCount, setVisibleCount] = useState(10)
  const measureRef = useRef(null)
  const inputId = useId()
  const listId = useId()
  const search = query.trim().toLowerCase()
  const available = options.filter((name) => !selected.includes(name))
  const matches = search
    ? available.filter((name) => name.toLowerCase().includes(search))
      .sort((a, b) => Number(!a.toLowerCase().startsWith(search)) - Number(!b.toLowerCase().startsWith(search)))
    : [...new Set([...popular, ...available])].filter((name) => available.includes(name))
  const suggestions = search ? matches.slice(0, PILL_SEARCH_LIMIT)
    : expanded ? matches : matches.slice(0, visibleCount)

  useLayoutEffect(() => {
    const container = measureRef.current
    if (!container) return undefined
    function measure() {
      const pills = [...container.children]
      if (!pills.length || !container.clientWidth) return
      const firstTop = pills[0].offsetTop
      const firstRow = pills.filter((pill) => pill.offsetTop === firstTop)
      const secondTop = pills[firstRow.length]?.offsetTop
      const count = secondTop == null ? pills.length
        : pills.filter((pill) => pill.offsetTop <= secondTop).length
      setVisibleCount(count)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  })

  function add(name) {
    onToggle(name)
    setQuery('')
  }

  return (
    <fieldset className="mv-pill-picker">
      <legend>{label}</legend>
      {selected.length > 0 && (
        <div className="mv-pill-selected">
          {selected.map((name) => (
            <button key={name} type="button" className="mv-pill mv-pill-on"
              onClick={() => onToggle(name)} aria-label={`Remove ${name}`}>
              {name}<span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
      <input id={inputId} type="search" value={query} autoComplete="off"
        aria-label={`Search ${label.toLowerCase()}`} aria-controls={listId}
        placeholder={`Search ${options.length} ${label.toLowerCase()}s...`}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (search && suggestions[0]) add(suggestions[0])
          } else if (event.key === 'Backspace' && query === '' && selected.length > 0) {
            onToggle(selected[selected.length - 1])
          }
        }} />
      <div className="mv-pill-heading">
        <span className="mv-pill-hint">{search ? 'Matches' : 'Genres'}</span>
        {!search && matches.length > visibleCount && (
          <button type="button" className="mv-pill mv-pill-more" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>{expanded ? 'See less' : 'See more'}</button>
        )}
      </div>
      <div className="mv-pill-measure" ref={measureRef} aria-hidden="true">
        {!search && matches.map((name) => (
          <span key={name} className="mv-pill mv-pill-add"><span>+</span>{name}</span>
        ))}
      </div>
      <div id={listId} className="mv-pill-suggestions">
        {suggestions.map((name) => (
          <button key={name} type="button" className="mv-pill mv-pill-add" onClick={() => add(name)}
            aria-label={`Add ${name}`}>
            <span aria-hidden="true">+</span>{name}
          </button>
        ))}
        {suggestions.length === 0 && (
          <span className="mv-pill-empty">{search ? `No ${label.toLowerCase()} matches "${query.trim()}".` : `Search to add more.`}</span>
        )}
      </div>
    </fieldset>
  )
}

function EntryForm({ initialEntry, onSubmit, onBack, popular }) {
  const dialogRef = useRef(null)
  const titleRef = useRef(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    titleRef.current.focus()
    return () => dialog.close()
  }, [])

  function wrapTab(event) {
    if (event.key !== 'Tab') return
    const controls = [...event.currentTarget.querySelectorAll('button, input, select, textarea')]
      .filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length)
    const first = controls[0]
    const last = controls.at(-1)
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault()
      const target = event.shiftKey ? last : first
      target?.focus()
    }
  }

  const [title, setTitle] = useState(initialEntry?.title || '')
  const [type, setType] = useState(initialEntry?.type || 'Anime')
  const [status, setStatus] = useState(initialEntry?.status || 'Planned')
  const [current, setCurrent] = useState(
    initialEntry?.currentProgress == null ? '' : String(initialEntry.currentProgress),
  )
  const [total, setTotal] = useState(
    initialEntry?.totalProgress == null ? '' : String(initialEntry.totalProgress),
  )
  const [rating, setRating] = useState(initialEntry?.rating || '')
  const [startDate, setStartDate] = useState(initialEntry?.startDate || '')
  const [finishDate, setFinishDate] = useState(initialEntry?.finishDate || '')
  const [genre, setGenre] = useState(
    Array.isArray(initialEntry?.genre)
      ? initialEntry.genre
      : initialEntry?.genre
        ? initialEntry.genre.split(',').map((item) => item.trim())
        : []
  )
  const [coverFileName, setCoverFileName] = useState('')
  const [description, setDescription] = useState(initialEntry?.description || '')
  const [coverUrl, setCoverUrl] = useState(initialEntry?.coverImage || '')
  const [error, setError] = useState('')

  const unit = PROGRESS_UNITS[type] || 'Unit'
  const [history, setHistory] = useState(() => historyFor(initialEntry))
  const [historyEdited, setHistoryEdited] = useState(false)
  function updateCurrent(value) {
    setCurrent(value)
    const number = value.trim() === '' ? 0 : Number(value)
    if (Number.isInteger(number) && number >= 0) {
      setHistory((previous) => resizeHistory(previous, number, unit))
      setHistoryEdited(true)
    }
  }
  function updateHistory(rows) {
    setHistory(rows)
    setCurrent(String(historyCount(rows)))
    setHistoryEdited(true)
  }

  // Edit counter: each hand edit gets the next number. Auto-fill skips any
  // field the user edited after the suggestion search started.
  const editCount = useRef(0)
  const editedAt = useRef({})
  function markEdited(field) {
    editCount.current += 1
    editedAt.current[field] = editCount.current
  }

  async function handleCoverUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Please choose an image smaller than 15 MB.')
      return
    }
    setError('')
    try {
      const cover = await compressCover(file)
      if (cover.length > MAX_SAVED_COVER_CHARS) {
        setError('This image is too large to save. Please choose a smaller one.')
        return
      }
      markEdited('cover')
      setCoverUrl(cover)
    } catch (uploadError) {
      setError(uploadError.message)
    }
  }

  // ---- Auto-fill suggestions while typing the title ----
  const lookupSource = lookupSourceFor(type)
  const lookupQuery = title.trim()
  const lookupKey = lookupSource && lookupQuery.length >= 3 ? `${lookupSource}:${lookupQuery}` : null
  const [lookup, setLookup] = useState({ key: null, state: 'idle', items: [] })
  // Editing an existing entry: don't search until the user changes the title.
  const [lookupClosed, setLookupClosed] = useState(Boolean(initialEntry))

  useEffect(() => {
    if (!lookupKey || lookupClosed) return undefined
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const startedAt = editCount.current
      setLookup({ key: lookupKey, state: 'loading', items: [], startedAt })
      try {
        const items = await searchLookup(lookupSource, lookupQuery, unit, controller.signal)
        setLookup({ key: lookupKey, state: 'done', items, startedAt })
      } catch (lookupError) {
        if (lookupError.name !== 'AbortError') setLookup({ key: lookupKey, state: 'error', items: [], startedAt })
      }
    }, 500)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [lookupKey, lookupClosed, lookupSource, lookupQuery, unit])

  const showLookup = !lookupClosed && lookupKey !== null && lookup.key === lookupKey

  async function applySuggestion(item) {
    const searchStartedAt = lookup.startedAt ?? 0
    // true when the user changed this field by hand after the search started
    const userOwns = (field) => (editedAt.current[field] || 0) > searchStartedAt
    const descriptionWasEmpty = !description.trim()
    const fill = (data) => {
      if (data.total && !userOwns('total')) setTotal(String(data.total))
      if (data.genres?.length && !userOwns('genre')) setGenre((previous) => [...new Set([...previous, ...data.genres])])
      if (data.description && descriptionWasEmpty && !userOwns('description')) setDescription(data.description)
    }
    if (item.title) setTitle(item.title)
    if (item.cover && !userOwns('cover')) setCoverUrl(item.cover)
    fill(item)
    setLookupClosed(true)
    // Some sources (TVmaze, IMDb) send episodes / genres / plot in a second request.
    if (item.loadDetails) {
      try {
        fill(await item.loadDetails())
      } catch {
        // The basic details are already filled; the rest can be typed in.
      }
    }
  }

  function toggleGenre(selectedGenre) {
    markEdited('genre')
    setGenre((previous) =>
      previous.includes(selectedGenre)
        ? previous.filter((item) => item !== selectedGenre)
        : [...previous, selectedGenre]
    )
  }

  function submit(event) {
    event.preventDefault()
    setError('')
    if (!title.trim()) return setError('Title is required.')

    const currentValue = current.trim() === '' ? null : Number(current)
    const totalValue = total.trim() === '' ? null : Number(total)
    if (currentValue !== null && (!Number.isInteger(currentValue) || currentValue < 0)) {
      return setError('Current progress must be a non-negative whole number.')
    }
    if (totalValue !== null && (!Number.isInteger(totalValue) || totalValue <= 0)) {
      return setError('Total progress must be a positive whole number.')
    }
    if (currentValue !== null && totalValue !== null && currentValue > totalValue) {
      return setError('Current progress cannot exceed total progress.')
    }
    if (historyEdited && history.some((row) => row.date.length === 10 && row.date > todayISO())) {
      return setError('Progress dates cannot be in the future.')
    }
    if (historyEdited) {
      const groups = numberedHistory(history).sort((a, b) => a.start - b.start)
      if (groups.some((row, index) => index > 0 && row.start <= groups[index - 1].end)) {
        return setError('Progress numbers cannot overlap. Give each unit only one date group.')
      }
    }

    const startDateValue = parseDateInput(startDate)
    const finishDateValue = parseDateInput(finishDate)
    if (startDateValue === null) {
      return setError('Enter a valid Start Date, e.g. 19 Nov 2026, Nov 2026, or 2026.')
    }
    if (finishDateValue === null) {
      return setError('Enter a valid Finish Date, e.g. 19 Nov 2026, Nov 2026, or 2026.')
    }
    if (isFinishBeforeStart(startDateValue, finishDateValue)) {
      return setError('Finish Date cannot be before Start Date.')
    }

    const saveError = onSubmit({
      title: title.trim(), type, status,
      currentProgress: currentValue === null && totalValue !== null ? 0 : currentValue,
      totalProgress: totalValue,
      progressUnit: unit,
      rating: rating || null,
      startDate: startDateValue,
      finishDate: finishDateValue,
      genre: genre.filter((item) => GENRE_OPTIONS.includes(item)),
      description: description.trim(),
      coverImage: coverUrl.trim(),
      ...((historyEdited || !initialEntry) && { progressHistory: history }),
    })
    if (saveError) setError(saveError)
  }

  return (
    <dialog ref={dialogRef} className="mv-modal-backdrop mv-entry-dialog" aria-labelledby="entry-form-title"
      onCancel={(event) => event.preventDefault()} onKeyDown={wrapTab}>
      <section className="mv-modal">
        <div className="mv-modal-header">
          <div>
            <span className="mv-eyebrow">{initialEntry ? 'UPDATE YOUR LIBRARY' : 'EXPAND YOUR LIBRARY'}</span>
            <h2 id="entry-form-title">{initialEntry ? 'Edit entry' : 'Create new entry'}</h2>
          </div>
          <button className="mv-close" type="button" onClick={onBack} aria-label="Close form">×</button>
        </div>

        <form onSubmit={submit} className="mv-form">
          <label>Title *
            <input ref={titleRef} value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setLookupClosed(false)
              }}
              placeholder="Enter title" />
          </label>
          {showLookup && (
            <div className="mv-lookup" aria-live="polite">
              <div className="mv-lookup-head">
                <span>
                  {lookup.state === 'loading' && `Searching ${LOOKUP_SOURCE_NAMES[lookupSource]}...`}
                  {lookup.state === 'error' && `Could not reach ${LOOKUP_SOURCE_NAMES[lookupSource]}. You can fill the details yourself.`}
                  {lookup.state === 'done' && (lookup.items.length
                    ? `Suggestions from ${LOOKUP_SOURCE_NAMES[lookupSource]}. Pick one to fill cover and total.`
                    : `No match found on ${LOOKUP_SOURCE_NAMES[lookupSource]}.`)}
                </span>
                <button type="button" className="mv-lookup-close" onClick={() => setLookupClosed(true)}
                  aria-label="Hide suggestions">×</button>
              </div>
              {lookup.items.length > 0 && (
                <ul>
                  {lookup.items.map((item) => (
                    <li key={item.key}>
                      <button type="button" onClick={() => applySuggestion(item)}>
                        {item.cover
                          ? <img src={item.cover} alt="" loading="lazy" />
                          : <span className="mv-lookup-nocover" />}
                        <span className="mv-lookup-text">
                          <strong>{item.title}</strong>
                          {item.details && <small>{item.details}</small>}
                        </span>
                        <span className="mv-lookup-source">{item.source}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="mv-form-grid mv-cover-row">
            <label>Image URL
              {/* An uploaded cover is a long data: URL, so show a short note instead of it. */}
              <input value={coverUrl.startsWith('data:') ? '' : coverUrl}
                onChange={(event) => { markEdited('cover'); setCoverUrl(event.target.value) }}
                placeholder={coverUrl.startsWith('data:') ? 'Using the uploaded image' : 'https://example.com/cover.jpg'} />
            </label>
            <div className="mv-file-field">
              <span className="mv-file-label">Cover image</span>
              <label className="mv-file-picker">
                <input className="mv-visually-hidden" type="file" accept="image/*"
                  onChange={(event) => {
                    setCoverFileName(event.target.files?.[0]?.name || '')
                    handleCoverUpload(event)
                  }} />
                <span className="mv-file-button">Choose file</span>
                <span className="mv-file-name">{coverFileName || 'No file chosen'}</span>
              </label>
            </div>
          </div>
          {coverUrl && <CoverImage key={coverUrl} className="mv-form-cover-preview"
            url={coverUrl} alt="Cover preview" />}

          <div className="mv-form-grid">
            <label>Type *
              <select
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                {TYPE_OPTIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label>Status *
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                {STATUSES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Current progress ({unit})
              <input type="number" min="0" step="1" value={current}
                onChange={(event) => updateCurrent(event.target.value)} placeholder="0" />
            </label>
            <label>Total {pluralUnit(unit)} (optional)
              <input type="number" min="1" step="1" value={total}
                onChange={(event) => { markEdited('total'); setTotal(event.target.value) }} placeholder="Unknown" />
            </label>
            <label>Start Date
              <input type="text" value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                placeholder="e.g. 19 Nov 2026, Nov 2026, or 2026" />
            </label>
            <label>Finish Date
              <input type="text" value={finishDate}
                onChange={(event) => setFinishDate(event.target.value)}
                placeholder="e.g. 19 Nov 2026, Nov 2026, or 2026" />
            </label>
          </div>
          <ProgressHistoryEditor rows={history} unit={unit} onChange={updateHistory} />
          <fieldset className="mv-rating-radios">
            <legend>Rating</legend>
            {[{ rating: '', label: 'Unrated', color: '#8d8799' },
              ...GAUGE_SEGMENTS.map((segment) => ({ ...segment, label: segment.rating }))].map((option) => (
              <label key={option.label} className="mv-rating-radio" style={{ '--rating-color': option.color }}>
                <input type="radio" name="entry-rating" value={option.rating}
                  checked={rating === option.rating} onChange={() => setRating(option.rating)} />
                <span>{option.label}</span>
              </label>
            ))}
          </fieldset>
          <label>Description
            <textarea rows="3" value={description}
              onChange={(event) => { markEdited('description'); setDescription(event.target.value) }}
              placeholder="Add a short description..." />
          </label>

          <PillPicker label="Genre" options={GENRE_OPTIONS} selected={genre}
            popular={popular?.genre || DEFAULT_GENRE_PILLS} onToggle={toggleGenre} />
          {error && <p className="mv-error" role="alert">{error}</p>}
          <div className="mv-form-actions">
            <button className="mv-button mv-button-secondary" type="button" onClick={onBack}>Back</button>
            <button className="mv-button" type="submit">{initialEntry ? 'Save changes' : 'Create entry'}</button>
          </div>
        </form>
      </section>
    </dialog>
  )
}

// Genre pie chart colors (dark-mode categorical palette, fixed order).
// The 7 biggest genres get a color; the rest are folded into "Other".

export { EntryForm }
