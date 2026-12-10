import { useEffect, useMemo, useState } from 'react'
import './App.css'

const TYPE_OPTIONS = [
  'Other',
  'Anime',
  'Movie',
  'TV Show',
  'TV Special',
  'Episode',
  'Season',
  'ONA',
  'OVA',
  'Documentary',
  'Short Film',
  'Web Series',
  'Mini-Series',
  'Reality Show',
  'Talk Show',
  'Game Show',
  'Music Video',
  'Podcast',
  'Audio Drama',
  'Live Performance',
  'Stand-up Comedy',
  'Educational Video',
  'Video Game',
  'Interactive Fiction',
  'VR Experience',
  'Advertisement',
  'Trailer',
  'Behind the Scenes',
  'Concert Film',
  'Manga',
  'Manhwa',
  'Manhua',
  'Webtoon',
  'Light Novel',
  'Book',
  'Poetry',
  'Novel',
  'Comic',
  'One-Shot',
  'Short Story',
  'Novella',
  'Graphic Novel',
  'Web Novel',
  'Visual Novel',
  'Anthology',
  'Biography',
  'Autobiography',
  'Memoir',
  'Essay',
  'Play / Drama',
  'Screenplay',
  'Artbook',
  'Encyclopedia',
  'Journal',
  'Textbook',
  'Travelogue',
  'Fable',
  'Mythology',
  'Folklore',
]

const GENRE_OPTIONS = [
  'Action',
  'Adventure',
  'Avant Garde',
  'Award Winning',
  'Boys Love',
  'Comedy',
  'Drama',
  'Echhi',
  'Erotica',
  'Fantasy',
  'Girls Love',
  'Gourmet',
  'Hentai',
  'Horror',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Suspense',
]

const PROGRESS_UNITS = {
  Other: 'Part',
  Anime: 'Episode',
  'TV Show': 'Episode',
  'TV Special': 'Episode',
  Episode: 'Episode',
  Season: 'Episode',
  ONA: 'Episode',
  OVA: 'Episode',
  Movie: 'Part',
  Documentary: 'Part',
  'Short Film': 'Part',
  'Web Series': 'Episode',
  'Mini-Series': 'Episode',
  'Reality Show': 'Episode',
  'Talk Show': 'Episode',
  'Game Show': 'Episode',
  'Music Video': 'Part',
  Podcast: 'Episode',
  'Audio Drama': 'Episode',
  'Live Performance': 'Part',
  'Stand-up Comedy': 'Part',
  'Educational Video': 'Part',
  'Video Game': 'Progress',
  'Interactive Fiction': 'Progress',
  'VR Experience': 'Progress',
  Advertisement: 'Part',
  Trailer: 'Part',
  'Behind the Scenes': 'Part',
  'Concert Film': 'Part',
  Book: 'Page',
  Novel: 'Page',
  Poetry: 'Poem',
  Manga: 'Chapter',
  Manhwa: 'Chapter',
  Manhua: 'Chapter',
  Webtoon: 'Episode',
  'Light Novel': 'Page',
  Comic: 'Issue',
  'One-Shot': 'Page',
  'Short Story': 'Page',
  Novella: 'Page',
  'Graphic Novel': 'Page',
  'Web Novel': 'Chapter',
  'Visual Novel': 'Route',
  Anthology: 'Story',
  Biography: 'Page',
  Autobiography: 'Page',
  Memoir: 'Page',
  Essay: 'Page',
  'Play / Drama': 'Act',
  Screenplay: 'Page',
  Artbook: 'Page',
  Encyclopedia: 'Entry',
  Journal: 'Entry',
  Textbook: 'Page',
  Travelogue: 'Page',
  Fable: 'Story',
  Mythology: 'Story',
  Folklore: 'Story',
}

const STATUSES = ['Planned', 'In Progress', 'On Hold', 'Dropped', 'Completed']
const RATINGS = ['Masterpiece', 'Recommended', 'TimePass', 'Not Worth the Hype']
const STORAGE_KEY = 'mediaEntries'

const starterEntries = [
  {
    id: 'sample-anime',
    title: 'Example Anime',
    type: 'Other',
    status: 'In Progress',
    currentProgress: 5,
    totalProgress: 12,
    progressUnit: 'Episode',
    rating: 'Recommended',
    genre: ['Action', 'Adventure'],
    description: 'A sample entry. You can edit or delete it.',
    coverImage: '',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'sample-manga',
    title: 'Example Manga',
    type: 'Other',
    status: 'Planned',
    currentProgress: 0,
    totalProgress: null,
    progressUnit: 'Chapter',
    rating: null,
    genre: ['Adventure'],
    description: '',
    coverImage: '',
    createdAt: new Date(Date.now() - 1000).toISOString(),
  },
]


function loadEntries() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (stored === null) return starterEntries

    const parsed = JSON.parse(stored)

    if (!Array.isArray(parsed)) return starterEntries

    return parsed
      .filter((entry) => {
        if (
          !entry ||
          typeof entry !== 'object' ||
          typeof entry.id !== 'string' ||
          typeof entry.title !== 'string' ||
          !entry.title.trim() ||
          !STATUSES.includes(entry.status)
        ) return false

        const type = ['Other Media', 'Other Literature'].includes(entry.type)
          ? 'Other'
          : entry.type

        return TYPE_OPTIONS.includes(type) &&
          (entry.currentProgress === null ||
            (Number.isInteger(entry.currentProgress) &&
              entry.currentProgress >= 0)) &&
          (entry.totalProgress === null ||
            (Number.isInteger(entry.totalProgress) &&
              entry.totalProgress > 0)) &&
          (entry.currentProgress === null ||
            entry.totalProgress === null ||
            entry.currentProgress <= entry.totalProgress)
      })
      .map((entry) => {
        const type = ['Other Media', 'Other Literature'].includes(entry.type)
          ? 'Other'
          : entry.type

        const oldGenres = Array.isArray(entry.genre)
          ? entry.genre
          : entry.genre
            ? entry.genre.split(',').map((genre) => genre.trim())
            : []

        return {
          ...entry,
          category: undefined,
          type,
          rating: RATINGS.includes(entry.rating) ? entry.rating : null,
          genre: oldGenres.filter((genre) =>
            GENRE_OPTIONS.includes(genre)
          ),
          description: entry.description || '',
          coverImage: entry.coverImage || '',
          startDate: entry.startDate || '',
          finishDate: entry.finishDate || '',
          progressUnit: entry.progressUnit || PROGRESS_UNITS[type] || 'Unit',
          createdAt: entry.createdAt || new Date().toISOString(),
        }
      })
  } catch (error) {
    console.error('Could not load MediaVault entries:', error)
    return starterEntries
  }
}

function formatProgress(entry) {
  const current = entry.currentProgress ?? 0
  const unit = entry.progressUnit || 'Unit'
  if (entry.totalProgress === null) return `${current} ${unit}${current === 1 ? '' : 's'}`
  return `${current} / ${entry.totalProgress} ${unit.toLowerCase()}s`
}

const MONTHS = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
}

function isValidDateParts(year, month, day) {
  if (year < 1 || year > 9999 || month < 1 || month > 12) return false
  const daysInMonth = new Date(year, month, 0).getDate()
  return day >= 1 && day <= daysInMonth
}

// Returns YYYY-MM-DD, YYYY-MM, YYYY, or null when the input is invalid.
function parseDateInput(value) {
  const input = value.trim()
  if (!input) return ''

  let match = input.match(/^(\d{4})$/)
  if (match) return Number(input) >= 1 ? input : null

  match = input.match(/^(\d{4})-(\d{1,2})$/)
  if (match) {
    const year = Number(match[1])
    const month = Number(match[2])
    return year >= 1 && month >= 1 && month <= 12
      ? `${match[1]}-${String(month).padStart(2, '0')}`
      : null
  }

  match = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (match) {
    const [, yearText, monthText, dayText] = match
    const year = Number(yearText)
    const month = Number(monthText)
    const day = Number(dayText)
    return isValidDateParts(year, month, day)
      ? `${yearText}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      : null
  }

  // Pakistan-friendly numeric format: DD/MM/YYYY or DD-MM-YYYY.
  match = input.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/)
  if (match) {
    const day = Number(match[1])
    const month = Number(match[2])
    const year = Number(match[3])
    return isValidDateParts(year, month, day)
      ? `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      : null
  }

  // Month and year, e.g. "Nov 2026" or "November 2026".
  match = input.match(/^([a-z]+)[,\s]+(\d{4})$/i)
  if (match && MONTHS[match[1].toLowerCase()]) {
    const month = MONTHS[match[1].toLowerCase()]
    return `${match[2]}-${String(month).padStart(2, '0')}`
  }

  // Day, month name and year, e.g. "19 Nov 2026".
  match = input.match(/^(\d{1,2})\s+([a-z]+)[,\s]+(\d{4})$/i)
  if (match && MONTHS[match[2].toLowerCase()]) {
    const day = Number(match[1])
    const month = MONTHS[match[2].toLowerCase()]
    const year = Number(match[3])
    return isValidDateParts(year, month, day)
      ? `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      : null
  }

  // Month name, day and year, e.g. "Nov 19, 2026".
  match = input.match(/^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i)
  if (match && MONTHS[match[1].toLowerCase()]) {
    const month = MONTHS[match[1].toLowerCase()]
    const day = Number(match[2])
    const year = Number(match[3])
    return isValidDateParts(year, month, day)
      ? `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      : null
  }

  return null
}

function formatDate(value) {
  if (!value) return ''
  const normalized = parseDateInput(value)
  if (normalized === null) return value

  if (/^\d{4}$/.test(normalized)) return normalized

  const [year, month, day] = normalized.split('-').map(Number)
  const date = new Date(year, month - 1, day || 1)

  if (!day) {
    return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  }

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function EntryCard({ entry, onProgress, onStatus, onTotal, onRating, onDelete, onEdit }) {
  const [totalInput, setTotalInput] = useState(
    entry.totalProgress === null ? '' : String(entry.totalProgress),
  )

  useEffect(() => {
    setTotalInput(entry.totalProgress === null ? '' : String(entry.totalProgress))
  }, [entry.totalProgress])

  const percentage = entry.totalProgress > 0
    ? Math.min(100, Math.round(((entry.currentProgress ?? 0) / entry.totalProgress) * 100))
    : null
  const lockedCompleted = entry.status === 'Completed' &&
    entry.totalProgress !== null &&
    entry.currentProgress !== entry.totalProgress

  return (
    <article className="mv-card">
      {entry.coverImage ? (
        <img className="mv-cover" src={entry.coverImage} alt={`${entry.title} cover`} />
      ) : (
        <div className="mv-cover mv-cover-placeholder"><img src="/media-vault-icon.svg" alt=":(" /></div>
      )}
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
          <strong>{formatProgress(entry)}</strong>
          {percentage !== null && <span>{percentage}%</span>}
        </div>
        {percentage !== null && (
          <div className="mv-progress-track" role="progressbar"
            aria-label={`${entry.title} completion`}
            aria-valuemin="0" aria-valuemax="100" aria-valuenow={percentage}>
            <div className="mv-progress-fill" style={{ width: `${percentage}%` }} />
          </div>
        )}

        <div className="mv-card-controls">
          <label>
            Status
            <select value={entry.status} onChange={(event) => onStatus(entry.id, event.target.value)}>
              {STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
          <label>
            Rating
            <select value={entry.rating || ''} onChange={(event) => onRating(entry.id, event.target.value || null)}>
              <option value="">Unrated</option>
              {RATINGS.map((rating) => <option key={rating}>{rating}</option>)}
            </select>
          </label>
        </div>

        <div className="mv-progress-editor">
          <label>
            Total {entry.progressUnit || 'Units'} (blank = unknown)
            <input
              type="number" min="1" step="1" value={totalInput}
              onChange={(event) => setTotalInput(event.target.value)}
            />
          </label>
          <button className="mv-button mv-button-secondary" type="button"
            onClick={() => {
              const value = totalInput.trim() === '' ? null : Number(totalInput)
              const accepted = onTotal(entry.id, value)
              if (!accepted) setTotalInput(entry.totalProgress === null ? '' : String(entry.totalProgress))
            }}>
            Save total
          </button>
        </div>

        <div className="mv-actions">
          <button className="mv-button mv-button-secondary" type="button"
            disabled={entry.currentProgress === null || entry.currentProgress <= 0 || lockedCompleted}
            onClick={() => onProgress(entry.id, (entry.currentProgress ?? 0) - 1)}>
            −1
          </button>
          <button className="mv-button" type="button"
            disabled={lockedCompleted || (entry.totalProgress !== null &&
              (entry.currentProgress ?? 0) >= entry.totalProgress)}
            onClick={() => onProgress(entry.id, (entry.currentProgress ?? 0) + 1)}>
            +1 {entry.progressUnit || 'Unit'}
          </button>
          <button className="mv-button mv-button-secondary" type="button" onClick={() => onEdit(entry)}>
            Edit
          </button>
          <button className="mv-button mv-button-danger" type="button" onClick={() => onDelete(entry.id)}>
            Delete
          </button>
        </div>
        {lockedCompleted && (
          <p className="mv-note">This entry remains Completed and progress is locked until you select a new status.</p>
        )}
        {entry.rating && <p className="mv-rating">Rating: {entry.rating}</p>}
      </div>
    </article>
  )
}

function EntryForm({ initialEntry, onSubmit, onBack }) {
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
  const [description, setDescription] = useState(initialEntry?.description || '')
  const [coverUrl, setCoverUrl] = useState(initialEntry?.coverImage || '')
  const [error, setError] = useState('')

  const unit = PROGRESS_UNITS[type] || 'Unit'

  function handleCoverUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Please choose an image smaller than 2 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => setCoverUrl(String(reader.result))
    reader.onerror = () => setError('Could not read that image.')
    reader.readAsDataURL(file)
  }

  function toggleGenre(selectedGenre) {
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

    const startDateValue = parseDateInput(startDate)
    const finishDateValue = parseDateInput(finishDate)
    if (startDateValue === null) {
      return setError('Enter a valid Start Date, e.g. 19 Nov 2026, Nov 2026, or 2026.')
    }
    if (finishDateValue === null) {
      return setError('Enter a valid Finish Date, e.g. 19 Nov 2026, Nov 2026, or 2026.')
    }

    onSubmit({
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
    })
  }

  return (
    <div className="mv-modal-backdrop" role="presentation">
      <section className="mv-modal" role="dialog" aria-modal="true"
        aria-labelledby="entry-form-title">
        <div className="mv-modal-header">
          <div>
            <span className="mv-eyebrow">{initialEntry ? 'UPDATE YOUR LIBRARY' : 'EXPAND YOUR LIBRARY'}</span>
            <h2 id="entry-form-title">{initialEntry ? 'Edit entry' : 'Create new entry'}</h2>
          </div>
          <button className="mv-close" type="button" onClick={onBack} aria-label="Close form">×</button>
        </div>

        <form onSubmit={submit} className="mv-form">
          <label>Title *
            <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter title" />
          </label>

          <div className="mv-form-grid">
            <label>Type *
              <select
                value={type}
                onChange={(event) => {
                  setType(event.target.value)
                  setCurrent('')
                  setTotal('')
                }}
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
                onChange={(event) => setCurrent(event.target.value)} placeholder="0" />
            </label>
            <label>Total {unit}s (optional)
              <input type="number" min="1" step="1" value={total}
                onChange={(event) => setTotal(event.target.value)} placeholder="Unknown" />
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
            <label>Rating
              <select value={rating} onChange={(event) => setRating(event.target.value)}>
                <option value="">Unrated</option>
                {RATINGS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <fieldset className="mv-genre-fieldset">
            <legend>Genre</legend>
            <div className="mv-genre-grid">
              {GENRE_OPTIONS.map((item) => (
                <label key={item} className="mv-genre-option">
                  <input
                    type="checkbox"
                    checked={genre.includes(item)}
                    onChange={() => toggleGenre(item)}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label>Description
            <textarea rows="3" value={description} onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a short description..." />
          </label>
          <label>Cover image URL
            <input value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)}
              placeholder="https://example.com/cover.jpg" />
          </label>
          <label>Or upload a cover image (max 2 MB)
            <input type="file" accept="image/*" onChange={handleCoverUpload} />
          </label>
          {coverUrl && <img className="mv-form-cover-preview" src={coverUrl} alt="Cover preview" />}

          {error && <p className="mv-error" role="alert">{error}</p>}
          <div className="mv-form-actions">
            <button className="mv-button mv-button-secondary" type="button" onClick={onBack}>Back</button>
            <button className="mv-button" type="submit">{initialEntry ? 'Save changes' : 'Create entry'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

function Sidebar({ page, setPage, collapsed, onToggle }) {
  const links = [
    ['dashboard', '/Home Icon.png', 'Dashboard'],
    ['entries', '/Entries Icon.png', 'All Entries'],
  ]

  return (
    <aside className="mv-sidebar">
      <button
        className="mv-brand-mark"
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <img src="/media-vault-icon.svg" alt="" />
      </button>

      <p className="mv-sidebar-label">WORKSPACE</p>

      <nav>
        {links.map(([id, icon, label]) => (
          <button
            key={id}
            className={`mv-nav-link ${page === id ? 'active' : ''}`}
            onClick={() => setPage(id)}
            title={collapsed ? label : ''}
          >
            <img
              src={icon}
              alt=""
              className="mv-nav-icon"
            />
            <span className="mv-nav-text">{label}</span>
          </button>
        ))}
      </nav>

      <div className="mv-sidebar-footer">Media Vault</div>
    </aside>
  )
}

export default function App() {
  const [entries, setEntries] = useState(loadEntries)
  const [page, setPage] = useState('dashboard')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [ratingFilter, setRatingFilter] = useState('All')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch (error) {
      console.error('Could not save MediaVault entries:', error)
      window.alert('Your browser could not save the library. Storage may be full.')
    }
  }, [entries])

  const sortedEntries = useMemo(() => [...entries].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  ), [entries])

  const visibleEntries = useMemo(() => sortedEntries.filter((entry) => {
    const matchesSearch = `${entry.title} ${entry.genre} ${entry.description}`
      .toLowerCase().includes(search.toLowerCase())
    const matchesType = typeFilter === 'All' || entry.type === typeFilter
    const matchesStatus = statusFilter === 'All' || entry.status === statusFilter
    const matchesRating = ratingFilter === 'All' ||
      (ratingFilter === 'Unrated' ? !entry.rating : entry.rating === ratingFilter)
    return matchesSearch && matchesType && matchesStatus && matchesRating
  }), [sortedEntries, search, typeFilter, statusFilter, ratingFilter])

  const stats = useMemo(() => ({
    total: entries.length,
    completed: entries.filter((entry) => entry.status === 'Completed').length,
    inProgress: entries.filter((entry) => entry.status === 'In Progress').length,
    planned: entries.filter((entry) => entry.status === 'Planned').length,
    onHold: entries.filter((entry) => entry.status === 'On Hold').length,
    dropped: entries.filter((entry) => entry.status === 'Dropped').length,
  }), [entries])

  function closeForm() {
    setIsCreateOpen(false)
    setEditingEntry(null)
  }

  function saveEntry(values) {
    if (values.status === 'Completed' && values.totalProgress === null) {
      window.alert('Enter a valid total before marking an entry Completed.')
      return
    }

    let status = values.status
    let currentProgress = values.currentProgress
    if (values.totalProgress !== null && currentProgress === values.totalProgress) {
      status = 'Completed'
    } else if (status === 'Completed') {
      const confirmed = window.confirm(
        'Mark this entry Completed? Current progress will be set equal to the total.',
      )
      if (!confirmed) return
      currentProgress = values.totalProgress
    }

    if (editingEntry) {
      setEntries((previous) => previous.map((entry) => entry.id === editingEntry.id
        ? { ...entry, ...values, status, currentProgress }
        : entry))
    } else {
      setEntries((previous) => [{
        ...values,
        status,
        currentProgress,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      }, ...previous])
    }
    closeForm()
  }

  function changeStatus(id, nextStatus) {
    const entry = entries.find((item) => item.id === id)
    if (!entry) return

    if (nextStatus === 'Completed') {
      if (!entry.totalProgress || entry.totalProgress <= 0) {
        window.alert('Enter a valid total progress before marking this entry Completed.')
        return
      }
      if ((entry.currentProgress ?? 0) !== entry.totalProgress) {
        const confirmed = window.confirm(
          `Complete "${entry.title}"? Progress will be set to ${entry.totalProgress}.`,
        )
        if (!confirmed) return
      }
      setEntries((previous) => previous.map((item) => item.id === id
        ? { ...item, currentProgress: item.totalProgress, status: 'Completed' }
        : item))
      return
    }
    setEntries((previous) => previous.map((item) => item.id === id
      ? { ...item, status: nextStatus }
      : item))
  }

  function changeProgress(id, nextProgress) {
    const entry = entries.find((item) => item.id === id)
    if (!entry || !Number.isInteger(nextProgress) || nextProgress < 0) return

    if (entry.status === 'Completed' && nextProgress < (entry.currentProgress ?? 0)) {
      const choice = window.prompt(
        'Choose a new status to change completed progress:\n1. In Progress\n2. On Hold\n3. Dropped\n\nCancel keeps the entry Completed.',
      )
      const choices = { 1: 'In Progress', 2: 'On Hold', 3: 'Dropped' }
      if (!choices[choice]) return
      setEntries((previous) => previous.map((item) => item.id === id
        ? { ...item, currentProgress: nextProgress, status: choices[choice] }
        : item))
      return
    }

    if (entry.totalProgress !== null && nextProgress > entry.totalProgress) return
    const reachesTotal = entry.totalProgress !== null && nextProgress === entry.totalProgress
    setEntries((previous) => previous.map((item) => item.id === id
      ? { ...item, currentProgress: nextProgress, status: reachesTotal ? 'Completed' : item.status }
      : item))
  }

  function changeTotal(id, nextTotal) {
    if (nextTotal !== null && (!Number.isInteger(nextTotal) || nextTotal <= 0)) {
      window.alert('Total progress must be a positive whole number.')
      return false
    }
    const entry = entries.find((item) => item.id === id)
    if (!entry) return false
    const current = entry.currentProgress ?? 0

    if (nextTotal !== null && nextTotal < current) {
      window.alert('Total cannot be smaller than current progress.')
      return false
    }

    if (entry.status === 'Completed' &&
      (nextTotal === null || nextTotal > current)) {
      if (nextTotal === null) {
        window.alert('A Completed entry must have a known total. Choose another status first.')
        return false
      }
      const choice = window.prompt(
        'The new total is greater than current progress. Choose a new status:\n1. In Progress\n2. On Hold\n3. Dropped\n\nCancel keeps the entry Completed with progress locked.',
      )
      const choices = { 1: 'In Progress', 2: 'On Hold', 3: 'Dropped' }
      const selectedStatus = choices[choice]
      setEntries((previous) => previous.map((item) => item.id === id
        ? { ...item, totalProgress: nextTotal, status: selectedStatus || 'Completed' }
        : item))
      return true
    }

    const isNowComplete = nextTotal !== null && current === nextTotal
    setEntries((previous) => previous.map((item) => item.id === id
      ? {
          ...item,
          totalProgress: nextTotal,
          status: isNowComplete ? 'Completed' : item.status,
        }
      : item))
    return true
  }

  function deleteEntry(id) {
    const entry = entries.find((item) => item.id === id)
    if (!entry) return
    if (!window.confirm(`Delete "${entry.title}"? This cannot be undone.`)) return
    setEntries((previous) => previous.filter((item) => item.id !== id))
  }

  const pageTitle = page === 'dashboard'
    ? 'Dashboard'
    : 'All Entries'

  return (
    <div className={`mv-app ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        page={page}
        setPage={setPage}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(prev => !prev)}
      />
      <main className="mv-main">
        <header className="mv-topbar">
          <div>
            <span className="mv-eyebrow">YOUR PERSONAL LIBRARY</span>
            <h1>{pageTitle}</h1>
          </div>
          <button className="mv-button" type="button"
            onClick={() => { setEditingEntry(null); setIsCreateOpen(true) }}>
            + Create entry
          </button>
        </header>

        {page === 'dashboard' && (
          <>
            <section className="mv-stats-grid" aria-label="Library statistics">
              {[
                ['Total entries', stats.total],
                ['Completed', stats.completed],
                ['In progress', stats.inProgress],
                ['Planned', stats.planned],
                ['On hold', stats.onHold],
                ['Dropped', stats.dropped],
              ].map(([label, value]) => (
                <article className="mv-stat-card" key={label}>
                  <span>{label}</span><strong>{value}</strong>
                </article>
              ))}
            </section>
            <section className="mv-section">
              <h2>Recently added</h2>
              <div className="mv-card-grid">
                {sortedEntries.slice(0, 5).map((entry) => (
                  <EntryCard key={entry.id} entry={entry} onProgress={changeProgress}
                    onStatus={changeStatus} onTotal={changeTotal} onRating={(id, rating) =>
                      setEntries((previous) => previous.map((item) => item.id === id ? { ...item, rating } : item))}
                    onDelete={deleteEntry} onEdit={(item) => { setEditingEntry(item); setIsCreateOpen(true) }} />
                ))}
              </div>
              {entries.length === 0 && <p className="mv-empty">Your library is empty. Create your first entry.</p>}
            </section>
          </>
        )}

        {page !== 'dashboard' && (
          <section className="mv-section">
            <div className="mv-library-toolbar">
              <div>
                <h2>{pageTitle} library</h2>
                <p className="mv-muted">{visibleEntries.length} matching entries</p>
              </div>
              <input className="mv-search" type="search" value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search titles, genres, descriptions..." />
            </div>
            <div className="mv-filters">
              <label>Type
                <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                  <option>All</option>
                  {TYPE_OPTIONS.map((type) => (<option key={type} value={type}>{type}</option>))}
                </select>
              </label>
              <label>Status
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option>All</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}
                </select>
              </label>
              <label>Rating
                <select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
                  <option>All</option><option>Unrated</option>
                  {RATINGS.map((rating) => <option key={rating}>{rating}</option>)}
                </select>
              </label>
              <button className="mv-button mv-button-secondary" type="button"
                onClick={() => {
                  setSearch('')
                  setTypeFilter('All')
                  setStatusFilter('All')
                  setRatingFilter('All')
                }}>
                Clear filters
              </button>
            </div>
            <div className="mv-card-grid">
              {visibleEntries.map((entry) => (
                <EntryCard key={entry.id} entry={entry} onProgress={changeProgress}
                  onStatus={changeStatus} onTotal={changeTotal}
                  onRating={(id, rating) => setEntries((previous) =>
                    previous.map((item) => item.id === id ? { ...item, rating } : item))}
                  onDelete={deleteEntry}
                  onEdit={(item) => { setEditingEntry(item); setIsCreateOpen(true) }} />
              ))}
            </div>
            {visibleEntries.length === 0 && <p className="mv-empty">No entries match these filters.</p>}
          </section>
        )}
      </main>

      {(isCreateOpen || editingEntry) && (
        <EntryForm key={editingEntry?.id || 'new-entry'} initialEntry={editingEntry}
          onSubmit={saveEntry} onBack={closeForm} />
      )}
    </div>
  )
}