import { normalizeHistory, historyFor, resizeHistory, historyActivity, historyBounds } from './progressHistory.js'

const TYPE_OPTIONS = [
  'Anime',
  'Manga',
  'Manhwa',
  'Mini-Series',
  'Movie',
  'ONA',
  'One-Shot',
  'Other',
  'TV Special',
  'OVA', 'Manhua', 'Webtoon', 'Light Novel', 'TV Show', 'Web Series', 'Reality Show',
  'Talk Show', 'Game Show', 'Season', 'Documentary', 'Short Film', 'Concert Film',
  'Book', 'Novel', 'Novella', 'Short Story', 'Graphic Novel', 'Comic', 'Poetry',
  'Anthology', 'Biography', 'Autobiography', 'Memoir', 'Essay', 'Play / Drama',
  'Screenplay', 'Artbook', 'Encyclopedia', 'Textbook', 'Travelogue', 'Fable',
  'Mythology', 'Folklore', 'Web Novel',
]

const BASE_GENRES = [
  'Action',
  'Adventure',
  'Avant Garde',
  'Award Winning',
  'Boys Love',
  'Comedy',
  'Drama',
  'Ecchi',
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

const ADDITIONAL_GENRES = [
  'Adult Cast',
  'Anthropomorphic',
  'CGDCT',
  'Childcare',
  'Combat Sports',
  'Crossdressing',
  'Delinquents',
  'Detective',
  'Educational',
  'Gag Humor',
  'Gore',
  'Harem',
  'High Stakes Game',
  'Historical',
  'Idols (Female)',
  'Idols (Male)',
  'Isekai',
  'Iyashikei',
  'Love Polygon',
  'Love Status Quo',
  'Magical Sex Shift',
  'Mahou Shoujo',
  'Martial Arts',
  'Mecha',
  'Medical',
  'Military',
  'Music',
  'Mythology',
  'Organized Crime',
  'Otaku Culture',
  'Parody',
  'Performing Arts',
  'Pets',
  'Psychological',
  'Racing',
  'Reincarnation',
  'Reverse Harem',
  'Samurai',
  'School',
  'Showbiz',
  'Space',
  'Strategy Game',
  'Super Power',
  'Survival',
  'Team Sports',
  'Time Travel',
  'Urban Fantasy',
  'Vampire',
  'Video Game',
  'Villainess',
  'Visual Arts',
  'Workplace',
]

const GENRE_OPTIONS = [...BASE_GENRES, ...ADDITIONAL_GENRES].sort((a, b) => a.localeCompare(b))

const PROGRESS_UNITS = {
  ...Object.fromEntries(['Book', 'Novel', 'Novella', 'Short Story', 'Graphic Novel', 'Comic', 'Poetry', 'Anthology', 'Biography', 'Autobiography', 'Memoir', 'Essay', 'Play / Drama', 'Screenplay', 'Artbook', 'Encyclopedia', 'Textbook', 'Travelogue', 'Fable', 'Mythology', 'Folklore', 'Web Novel'].map((type) => [type, 'Page'])),
  Other: 'Unknown',
  Movie: 'Part', Documentary: 'Part', 'Short Film': 'Part', 'Concert Film': 'Part',
  Anime: 'Episode',
  'TV Special': 'Episode',
  ONA: 'Episode',
  'Mini-Series': 'Episode',
  Manga: 'Chapter',
  Manhwa: 'Chapter',
  'One-Shot': 'Chapter',
  OVA: 'Episode', Manhua: 'Chapter', Webtoon: 'Chapter', 'Light Novel': 'Chapter',
  'TV Show': 'Episode', 'Web Series': 'Episode', 'Reality Show': 'Episode',
  'Talk Show': 'Episode', 'Game Show': 'Episode', Season: 'Episode',
}

const STATUSES = ['Planned', 'In Progress', 'On Hold', 'Dropped', 'Completed']
const RATINGS = ['Masterpiece', 'Recommended', 'TimePass', 'Not For Me']
const STORAGE_KEY = 'mediaEntries'

function entryTitleKey({ title, type }) {
  return JSON.stringify([type, title.trim().toLowerCase()])
}

const starterEntries = [
  {
    id: 'sample-anime',
    title: 'Example Anime',
    type: 'Anime',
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
    type: 'Manga',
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


function loadLibrary() {
  let stored = null
  try {
    stored = localStorage.getItem(STORAGE_KEY)

    if (stored === null) return { entries: starterEntries, rejected: [], stored }

    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) throw new Error('Saved library is not an array.')

    const rejected = []
    const entries = normalizeEntries(parsed, rejected)
    return { entries, rejected, stored }
  } catch (error) {
    console.error('Could not load MediaVault entries:', error)
    return { entries: [], rejected: [], stored, unreadable: true }
  }
}

// Cleans a list of saved entries (from localStorage or a backup file).
// Keep rejected local records so a later save preserves them for recovery.
function normalizeEntries(parsed, rejected = []) {
  return parsed
      .filter((entry) => {
        if (
          !entry ||
          typeof entry !== 'object' ||
          typeof entry.id !== 'string' ||
          typeof entry.title !== 'string' ||
          !entry.title.trim() ||
          !STATUSES.includes(entry.status)
        ) {
          rejected.push(entry)
          return false
        }

        const type = ['Other Media', 'Other Literature'].includes(entry.type)
          ? 'Other'
          : entry.type

        const valid = TYPE_OPTIONS.includes(type) &&
          (entry.currentProgress === null ||
            (Number.isInteger(entry.currentProgress) &&
              entry.currentProgress >= 0)) &&
          (entry.totalProgress === null ||
            (Number.isInteger(entry.totalProgress) &&
              entry.totalProgress > 0)) &&
          (entry.currentProgress === null ||
            entry.totalProgress === null ||
            entry.currentProgress <= entry.totalProgress)
        if (!valid) rejected.push(entry)
        return valid
      })
      // Older saves may still carry a `category` field. Categories are no
      // longer part of MediaVault, so it is dropped when loading.
      // eslint-disable-next-line no-unused-vars
      .map(({ category, themes, ...entry }) => {
        const type = ['Other Media', 'Other Literature'].includes(entry.type)
          ? 'Other'
          : entry.type

        const oldGenres = (Array.isArray(entry.genre)
          ? entry.genre
          : typeof entry.genre === 'string'
            ? entry.genre.split(',').map((genre) => genre.trim())
            : []
        ).map((genre) => (genre === 'Echhi' ? 'Ecchi' : genre))

        return {
          ...entry,
          type,
          rating: RATINGS.includes(entry.rating) ? entry.rating : null,
          genre: [...new Set([...oldGenres, ...(Array.isArray(themes) ? themes : [])])]
            .filter((genre) => GENRE_OPTIONS.includes(genre)),
          description: typeof entry.description === 'string' ? entry.description : '',
          coverImage: typeof entry.coverImage === 'string' ? entry.coverImage : '',
          startDate: typeof entry.startDate === 'string' ? entry.startDate : '',
          finishDate: typeof entry.finishDate === 'string' ? entry.finishDate : '',
          progressUnit: typeof entry.progressUnit === 'string' && entry.progressUnit
            ? entry.progressUnit
            : PROGRESS_UNITS[type] || 'Unit',
          createdAt: typeof entry.createdAt === 'string' || Number.isFinite(entry.createdAt)
            ? entry.createdAt
            : new Date().toISOString(),
          updatedAt: typeof entry.updatedAt === 'string' || Number.isFinite(entry.updatedAt)
            ? entry.updatedAt
            : undefined,
          activity: entry.activity && typeof entry.activity === 'object' && !Array.isArray(entry.activity)
            ? normalizeActivity(entry.activity, entry.progressUnit || PROGRESS_UNITS[type] || 'Unit')
            : {},
          activityDaily: normalizeDailyActivity(entry.activityDaily),
          ...(Array.isArray(entry.progressHistory) && {
            progressHistory: normalizeHistory(entry.progressHistory, entry.progressUnit || PROGRESS_UNITS[type] || 'Unit'),
          }),
        }
      })
}

// Plural form of a progress unit: Story -> Stories, Entry -> Entries,
// Progress stays Progress, everything else gets an "s".
function pluralUnit(unit, count = 2) {
  if (count === 1 || unit === 'Progress') return unit
  if (/[^aeiou]y$/i.test(unit)) return `${unit.slice(0, -1)}ies`
  return `${unit}s`
}

function formatProgress(entry) {
  const current = entry.currentProgress ?? 0
  const prefixes = { Unknown: '##', Unit: '##', Part: 'Pt', Episode: 'Ep', Chapter: 'Ch', Page: 'Pg' }
  const prefix = prefixes[entry.progressUnit] || entry.progressUnit || '##'
  const amount = entry.totalProgress == null ? current : `${current}/${entry.totalProgress}`
  return `${prefix} ${amount}`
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
  match = input.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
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

// Activity log: { 'YYYY-MM': { Episode: 5, Chapter: 10 } }, saved with the unit
// used at the time, so changing the Type later doesn't change old stats.
// Older saves stored a plain number per month; that is read as the entry's unit.
function normalizeActivity(activity, fallbackUnit) {
  const months = {}
  Object.entries(activity).forEach(([month, value]) => {
    if (Number.isFinite(value)) {
      if (value > 0) months[month] = { [fallbackUnit]: value }
    } else if (value && typeof value === 'object') {
      const units = Object.fromEntries(Object.entries(value)
        .filter(([, count]) => Number.isFinite(count) && count > 0))
      if (Object.keys(units).length) months[month] = units
    }
  })
  return months
}

function normalizeDailyActivity(activity) {
  if (!activity || typeof activity !== 'object' || Array.isArray(activity)) return {}
  return Object.fromEntries(Object.entries(activity)
    .filter(([day, units]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && units && typeof units === 'object' && !Array.isArray(units))
    .map(([day, units]) => [day, Object.fromEntries(Object.entries(units).filter(([, count]) => Number.isFinite(count)))]))
}

function todayISO() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

// Dates are stored as YYYY, YYYY-MM or YYYY-MM-DD. Compare only the part both
// dates have, so "Nov 2026" and "5 Nov 2026" count as the same month.
function isFinishBeforeStart(start, finish) {
  if (!start || !finish) return false
  const length = Math.min(start.length, finish.length)
  return finish.slice(0, length) < start.slice(0, length)
}

// Runs on every library change: changed entries get a fresh updatedAt, and an
// entry that just became Completed gets today's date as its Finish Date (if empty).
function stampChanges(previous, next) {
  const before = new Map(previous.map((entry) => [entry.id, entry]))
  const now = new Date().toISOString()
  return next.map((entry) => {
    const old = before.get(entry.id)
    if (old === entry) return entry
    const becameCompleted = entry.status === 'Completed' && old?.status !== 'Completed'
    const target = entry.currentProgress || 0
    const supplied = Array.isArray(entry.progressHistory) && entry.progressHistory !== old?.progressHistory
    const changed = supplied || (old ? target !== (old.currentProgress || 0) : target > 0)
    let history = supplied ? normalizeHistory(entry.progressHistory, entry.progressUnit) : historyFor(old)
    if (changed) {
      // A manually edited history may be shorter than the final progress after completion.
      history = resizeHistory(history, target, entry.progressUnit || 'Unit', old ? todayISO() : '')
    }
    const logs = changed ? historyActivity(history) : { activity: entry.activity || {}, activityDaily: entry.activityDaily || {} }
    const bounds = historyBounds(history)
    const oldBounds = historyBounds(historyFor(old))
    const allDatesKnown = history.length > 0 && history.every((row) => row.date.length === 10)
    const startDate = changed && bounds.first &&
      (!entry.startDate || bounds.first < entry.startDate ||
        (entry.startDate === old?.startDate && old?.startDate === oldBounds.first))
      ? bounds.first : entry.startDate
    let finishDate = entry.finishDate
    if (changed && entry.status === 'Completed' && allDatesKnown &&
      (!finishDate || (finishDate === old?.finishDate && old?.finishDate === oldBounds.last))) {
      finishDate = bounds.last
    }
    if (becameCompleted && !finishDate && old && target > (old.currentProgress || 0) &&
      history.at(-1)?.date.length === 10) {
      finishDate = history.at(-1).date
    }
    if (becameCompleted && !finishDate && !isFinishBeforeStart(startDate, todayISO()) && (!changed || allDatesKnown)) {
      finishDate = todayISO()
    }
    return {
      ...entry,
      ...logs,
      ...(changed && { progressHistory: history }),
      ...(changed && old && !Array.isArray(old.progressHistory) && Object.keys(old.activity || {}).length > 0 && {
        legacyActivity: old.legacyActivity || { activity: old.activity, activityDaily: old.activityDaily || {} },
      }),
      startDate,
      finishDate,
      updatedAt: now,
    }
  })
}

function countBy(entries, getValues) {
  const counts = new Map()
  entries.forEach((entry) => getValues(entry).forEach((value) => {
    counts.set(value, (counts.get(value) || 0) + 1)
  }))
  return counts
}


export { TYPE_OPTIONS, GENRE_OPTIONS, PROGRESS_UNITS, STATUSES, RATINGS, STORAGE_KEY, entryTitleKey, starterEntries, loadLibrary, normalizeEntries, pluralUnit, formatProgress, MONTHS, isValidDateParts, parseDateInput, formatDate, normalizeActivity, todayISO, isFinishBeforeStart, stampChanges, countBy }

const DEFAULT_GENRE_PILLS = ['Action', 'Romance', 'Comedy', 'Fantasy', 'Drama', 'Adventure', 'Mystery', 'Sci-Fi', 'School', 'Isekai']
// The most used names in the library first, then the fixed defaults.
function popularNames(entries, field, defaults, allowed) {
  const counts = countBy(entries, (entry) => (Array.isArray(entry[field]) ? entry[field] : []))
  const used = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name)
  return [...new Set([...used, ...defaults])].filter((name) => allowed.includes(name))
}

const GAUGE_SEGMENTS = [
  { rating: 'Not For Me', color: '#e2462e' },
  { rating: 'TimePass', color: '#f08a24' },
  { rating: 'Recommended', color: '#f6b12c' },
  { rating: 'Masterpiece', color: '#7cbd5e' },
]

export { DEFAULT_GENRE_PILLS, popularNames, GAUGE_SEGMENTS }

// Decide how a progress edit should be applied before showing any dialogs.
function planProgressChange(entry, next) {
  if (!entry || !Number.isInteger(next) || next < 0) return { action: 'ignore' }
  if (entry.totalProgress != null && next > entry.totalProgress) return { action: 'ignore' }
  const current = entry.currentProgress ?? 0
  if (entry.totalProgress != null && next === entry.totalProgress) {
    return { action: 'apply', status: 'Completed' }
  }
  if (entry.status === 'Completed' && next < current) return { action: 'choose', reason: 'completed' }
  if (entry.status === 'Planned' && next > current) return { action: 'choose', reason: 'started' }
  return { action: 'apply', status: entry.status }
}

export { planProgressChange }
