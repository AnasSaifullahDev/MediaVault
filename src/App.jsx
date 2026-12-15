import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'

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

const THEME_OPTIONS = [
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
const RATINGS = ['Masterpiece', 'Recommended', 'TimePass', 'Not For Me']
const STORAGE_KEY = 'mediaEntries'

function entryTitleKey({ title, type }) {
  return JSON.stringify([type, title.trim().toLowerCase()])
}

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
      .map(({ category, ...entry }) => {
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
          genre: oldGenres.filter((genre) =>
            GENRE_OPTIONS.includes(genre)
          ),
          themes: Array.isArray(entry.themes)
            ? entry.themes.filter((theme) => THEME_OPTIONS.includes(theme))
            : [],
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
  const unit = entry.progressUnit || 'Unit'
  if (entry.totalProgress === null) return `${current} ${pluralUnit(unit, current)}`
  return `${current} / ${entry.totalProgress} ${pluralUnit(unit, entry.totalProgress).toLowerCase()}`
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
    // Progress log for the "This month" chart: { 'YYYY-MM': units done that month }.
    // Only changes to an existing entry count; progress typed into a new entry is old history.
    let activity = entry.activity || {}
    const delta = old ? (entry.currentProgress ?? 0) - (old.currentProgress ?? 0) : 0
    if (delta !== 0) {
      const month = todayISO().slice(0, 7)
      const unit = entry.progressUnit || 'Unit'
      const monthUnits = activity[month] || {}
      activity = {
        ...activity,
        [month]: { ...monthUnits, [unit]: Math.max(0, (monthUnits[unit] || 0) + delta) },
      }
    }
    return {
      ...entry,
      activity,
      updatedAt: now,
      // Same rule as the form: never set a Finish Date before the Start Date
      // (e.g. a Start Date in the future). Then it stays empty.
      finishDate: becameCompleted && !entry.finishDate && !isFinishBeforeStart(entry.startDate, todayISO())
        ? todayISO()
        : entry.finishDate,
    }
  })
}

// ---- Cover image compression ----
// Covers are shown at most ~200px wide, so 600x900 keeps them sharp even on
// high-DPI phones. WebP at 0.92 quality has no visible quality loss.
const COVER_MAX_WIDTH = 600
const COVER_MAX_HEIGHT = 900
const COVER_QUALITY = 0.92
const MAX_SAVED_COVER_CHARS = 2.8 * 1024 * 1024 // about 2 MB of image data

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read that image.'))
    reader.readAsDataURL(file)
  })
}

async function compressCover(file) {
  const original = await readFileAsDataUrl(file)
  // Keep GIFs and SVGs as they are (animation / vector).
  if (file.type === 'image/gif' || file.type === 'image/svg+xml') return original

  const image = await new Promise((resolve, reject) => {
    const element = new Image()
    element.onload = () => resolve(element)
    element.onerror = () => reject(new Error('Could not open that image.'))
    element.src = original
  })
  const scale = Math.min(1, COVER_MAX_WIDTH / image.naturalWidth, COVER_MAX_HEIGHT / image.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const context = canvas.getContext('2d')
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const compressed = canvas.toDataURL('image/webp', COVER_QUALITY)
  // Use the original if the browser can't make WebP or the original is already smaller.
  return compressed.startsWith('data:image/webp') && compressed.length < original.length
    ? compressed
    : original
}

// ---- Auto-fill from AniList, MyAnimeList, Open Library, TVmaze and OMDb (IMDb) ----
const ANILIST_ANIME_TYPES = ['Anime', 'ONA', 'OVA', 'TV Special']
const ANILIST_MANGA_TYPES = ['Manga', 'Manhwa', 'Manhua', 'Webtoon', 'One-Shot', 'Light Novel']
const TV_TYPES = ['TV Show', 'Web Series', 'Mini-Series', 'Reality Show', 'Talk Show', 'Game Show', 'Season']
const MOVIE_TYPES = ['Movie', 'Documentary', 'Short Film', 'Concert Film']
// IMDb data comes from OMDb, which needs a free key: https://www.omdbapi.com/apikey.aspx
// Put it in a file named .env in the project folder:  VITE_OMDB_API_KEY=yourkey
const OMDB_API_KEY = import.meta.env.VITE_OMDB_API_KEY || ''
const OPEN_LIBRARY_TYPES = [
  'Book', 'Novel', 'Novella', 'Short Story', 'Graphic Novel', 'Comic', 'Poetry', 'Anthology',
  'Biography', 'Autobiography', 'Memoir', 'Essay', 'Play / Drama', 'Screenplay', 'Artbook',
  'Encyclopedia', 'Textbook', 'Travelogue', 'Fable', 'Mythology', 'Folklore', 'Web Novel',
]

function lookupSourceFor(type) {
  if (ANILIST_ANIME_TYPES.includes(type)) return 'anime'
  if (ANILIST_MANGA_TYPES.includes(type)) return 'manga'
  if (OPEN_LIBRARY_TYPES.includes(type)) return 'book'
  if (TV_TYPES.includes(type)) return 'tv'
  if (MOVIE_TYPES.includes(type) && OMDB_API_KEY) return 'movie'
  return null
}

const LOOKUP_SOURCE_NAMES = {
  anime: 'AniList + MyAnimeList',
  manga: 'AniList + MyAnimeList',
  book: 'Open Library',
  tv: OMDB_API_KEY ? 'TVmaze + IMDb' : 'TVmaze',
  movie: 'IMDb',
}

const ANILIST_QUERY = `query ($search: String, $type: MediaType) {
  Page(perPage: 6) {
    media(search: $search, type: $type, isAdult: false) {
      id format episodes chapters genres description(asHtml: false)
      title { romaji english }
      startDate { year }
      coverImage { large }
    }
  }
}`

function htmlToText(html) {
  if (!html) return ''
  const withSpaces = html.replace(/<br\s*\/?>/gi, ' ')
  const text = new DOMParser().parseFromString(withSpaces, 'text/html').body.textContent || ''
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > 600 ? `${clean.slice(0, 597)}...` : clean
}

async function searchAniList(query, mediaType, unit, signal) {
  const response = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query: ANILIST_QUERY, variables: { search: query, type: mediaType } }),
    signal,
  })
  if (!response.ok) throw new Error(`AniList error ${response.status}`)
  const json = await response.json()
  return (json.data?.Page?.media || []).map((media) => {
    const count = mediaType === 'ANIME' ? media.episodes : media.chapters
    const unitMatches = mediaType === 'ANIME' ? unit === 'Episode' : ['Chapter', 'Episode'].includes(unit)
    return {
      key: `anilist-${media.id}`,
      source: 'AniList',
      title: media.title?.english || media.title?.romaji || '',
      details: [media.format?.replaceAll('_', ' '), media.startDate?.year,
        count ? `${count} ${mediaType === 'ANIME' ? 'episodes' : 'chapters'}` : null].filter(Boolean).join(' · '),
      cover: media.coverImage?.large || '',
      total: unitMatches && count ? count : null,
      genres: (media.genres || []).filter((genre) => GENRE_OPTIONS.includes(genre)),
      // AniList lists Mecha, Music, Psychological and Mahou Shoujo as genres; here they are themes.
      themes: (media.genres || []).filter((genre) => THEME_OPTIONS.includes(genre)),
      description: htmlToText(media.description),
    }
  })
}

async function searchOpenLibrary(query, unit, signal) {
  const params = new URLSearchParams({
    title: query,
    limit: '6',
    fields: 'key,title,author_name,first_publish_year,cover_i,number_of_pages_median',
  })
  const response = await fetch(`https://openlibrary.org/search.json?${params}`, { signal })
  if (!response.ok) throw new Error(`Open Library error ${response.status}`)
  const json = await response.json()
  return (json.docs || []).map((doc) => ({
    key: `openlibrary-${doc.key}`,
    source: 'Open Library',
    title: doc.title || '',
    details: [doc.author_name?.[0], doc.first_publish_year,
      doc.number_of_pages_median ? `${doc.number_of_pages_median} pages` : null].filter(Boolean).join(' · '),
    cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : '',
    total: unit === 'Page' && doc.number_of_pages_median ? doc.number_of_pages_median : null,
    genres: [],
    description: '',
  }))
}

function matchGenres(names) {
  const aliases = { 'Science-Fiction': 'Sci-Fi', 'Science Fiction': 'Sci-Fi', Thriller: 'Suspense' }
  return [...new Set(names.map((name) => aliases[name] || name).filter((name) => GENRE_OPTIONS.includes(name)))]
}

// MyAnimeList data through Jikan (free, no key): https://docs.api.jikan.moe
async function searchJikan(query, kind, unit, signal) {
  const params = new URLSearchParams({ q: query, limit: '5', sfw: 'true' })
  const response = await fetch(`https://api.jikan.moe/v4/${kind}?${params}`, { signal })
  if (!response.ok) throw new Error(`MyAnimeList error ${response.status}`)
  const json = await response.json()
  return (json.data || []).map((item) => {
    const count = kind === 'anime' ? item.episodes : item.chapters
    const unitMatches = kind === 'anime' ? unit === 'Episode' : ['Chapter', 'Episode'].includes(unit)
    const year = item.year || item.aired?.prop?.from?.year || item.published?.prop?.from?.year
    return {
      key: `mal-${kind}-${item.mal_id}`,
      source: 'MAL',
      title: item.title_english || item.title || '',
      details: [item.type, year, count ? `${count} ${kind === 'anime' ? 'episodes' : 'chapters'}` : null]
        .filter(Boolean).join(' · '),
      cover: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || '',
      total: unitMatches && count ? count : null,
      genres: matchGenres((item.genres || []).map((genre) => genre.name)),
      themes: (item.themes || []).map((theme) => theme.name).filter((name) => THEME_OPTIONS.includes(name)),
      description: htmlToText(item.synopsis),
    }
  })
}

// TVmaze (free, no key). The episode count is loaded when you pick a show.
async function searchTvmaze(query, unit, signal) {
  const response = await fetch(`https://api.tvmaze.com/search/shows?${new URLSearchParams({ q: query })}`, { signal })
  if (!response.ok) throw new Error(`TVmaze error ${response.status}`)
  const json = await response.json()
  return json.slice(0, 5).map(({ show }) => ({
    key: `tvmaze-${show.id}`,
    source: 'TVmaze',
    title: show.name || '',
    details: [show.type, show.premiered?.slice(0, 4), show.network?.name || show.webChannel?.name]
      .filter(Boolean).join(' · '),
    cover: show.image?.original || show.image?.medium || '',
    total: null,
    genres: matchGenres(show.genres || []),
    description: htmlToText(show.summary),
    loadDetails: unit === 'Episode'
      ? async () => {
        const episodes = await fetch(`https://api.tvmaze.com/shows/${show.id}/episodes`).then((r) => r.json())
        return { total: Array.isArray(episodes) && episodes.length ? episodes.length : null }
      }
      : null,
  }))
}

// IMDb data through OMDb (needs a free key). Genres and plot load when you pick a title.
async function searchOmdb(query, omdbType, signal) {
  const params = new URLSearchParams({ apikey: OMDB_API_KEY, s: query, type: omdbType })
  const response = await fetch(`https://www.omdbapi.com/?${params}`, { signal })
  if (!response.ok) throw new Error(`IMDb error ${response.status}`)
  const json = await response.json()
  if (json.Response === 'False') {
    if (/not found/i.test(json.Error || '')) return []
    throw new Error(json.Error || 'IMDb error')
  }
  return (json.Search || []).slice(0, 5).map((item) => ({
    key: `imdb-${item.imdbID}`,
    source: 'IMDb',
    title: item.Title || '',
    details: [item.Type === 'series' ? 'Series' : 'Movie', item.Year].filter(Boolean).join(' · '),
    cover: item.Poster && item.Poster !== 'N/A' ? item.Poster : '',
    total: null,
    genres: [],
    description: '',
    loadDetails: async () => {
      const detailParams = new URLSearchParams({ apikey: OMDB_API_KEY, i: item.imdbID, plot: 'short' })
      const detail = await fetch(`https://www.omdbapi.com/?${detailParams}`).then((r) => r.json())
      return {
        genres: matchGenres((detail.Genre || '').split(',').map((genre) => genre.trim())),
        description: detail.Plot && detail.Plot !== 'N/A' ? detail.Plot : '',
      }
    },
  }))
}

// Runs every source for the type at once. One source failing is fine;
// results are mixed so each source shows near the top.
async function searchLookup(source, query, unit, signal) {
  const searches = {
    anime: [() => searchAniList(query, 'ANIME', unit, signal), () => searchJikan(query, 'anime', unit, signal)],
    manga: [() => searchAniList(query, 'MANGA', unit, signal), () => searchJikan(query, 'manga', unit, signal)],
    book: [() => searchOpenLibrary(query, unit, signal)],
    tv: [() => searchTvmaze(query, unit, signal),
      ...(OMDB_API_KEY ? [() => searchOmdb(query, 'series', signal)] : [])],
    movie: [() => searchOmdb(query, 'movie', signal)],
  }[source] || []
  const results = await Promise.allSettled(searches.map((search) => search()))
  const lists = results.filter((result) => result.status === 'fulfilled').map((result) => result.value)
  if (lists.length === 0) {
    const firstError = results[0]?.reason
    throw firstError?.name === 'AbortError' ? firstError : new Error('All sources failed')
  }
  const mixed = []
  for (let index = 0; mixed.length < 8 && lists.some((list) => index < list.length); index += 1) {
    lists.forEach((list) => { if (list[index]) mixed.push(list[index]) })
  }
  return mixed.slice(0, 8)
}

function CoverImage({ url, alt, className }) {
  const [failed, setFailed] = useState(false)
  if (!url || failed) {
    return <img className={`${className} mv-cover-placeholder`} src="/media-vault-icon.svg" alt="" />
  }

  return <img className={className} src={url} alt={alt} onError={() => setFailed(true)} />
}

function EntryCard({ entry, onProgress, onStatus, onTotal, onRating, onDelete, onEdit }) {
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
        {entry.themes?.length > 0 && (
          <div className="mv-genre-list mv-theme-list">
            {entry.themes.map((theme) => (
              <span key={theme} className="mv-theme-chip">
                {theme}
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
        {entry.rating && <p className="mv-rating">Rating: {entry.rating}</p>}
      </div>
    </article>
  )
}

const DEFAULT_GENRE_PILLS = ['Action', 'Romance', 'Comedy', 'Fantasy', 'Drama']
const DEFAULT_THEME_PILLS = ['School', 'Isekai', 'Martial Arts', 'Psychological', 'Reincarnation']
const PILL_SUGGESTIONS = 5
const PILL_SEARCH_LIMIT = 12

// The most used names in the library first, then the fixed defaults.
function popularNames(entries, field, defaults, allowed) {
  const counts = countBy(entries, (entry) => (Array.isArray(entry[field]) ? entry[field] : []))
  const used = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name)
  return [...new Set([...used, ...defaults])].filter((name) => allowed.includes(name))
}

// Search-and-pick pills for Genre / Theme. Picked names show as removable pills,
// a few popular ones are offered by default, the rest appear when you search.
function PillPicker({ label, options, selected, popular, onToggle, variant }) {
  const [query, setQuery] = useState('')
  const inputId = useId()
  const listId = useId()
  const search = query.trim().toLowerCase()
  const available = options.filter((name) => !selected.includes(name))
  const suggestions = search
    ? available
      .filter((name) => name.toLowerCase().includes(search))
      .sort((a, b) => Number(!a.toLowerCase().startsWith(search)) - Number(!b.toLowerCase().startsWith(search)))
      .slice(0, PILL_SEARCH_LIMIT)
    : popular.filter((name) => !selected.includes(name)).slice(0, PILL_SUGGESTIONS)

  function add(name) {
    onToggle(name)
    setQuery('')
  }

  return (
    <fieldset className={`mv-pill-picker mv-pill-picker-${variant}`}>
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
      <div id={listId} className="mv-pill-suggestions">
        <span className="mv-pill-hint">{search ? 'Matches' : 'Popular'}</span>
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
  const [themes, setThemes] = useState(
    Array.isArray(initialEntry?.themes) ? initialEntry.themes : [],
  )
  const [description, setDescription] = useState(initialEntry?.description || '')
  const [coverUrl, setCoverUrl] = useState(initialEntry?.coverImage || '')
  const [error, setError] = useState('')

  const unit = PROGRESS_UNITS[type] || 'Unit'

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
      if (data.themes?.length && !userOwns('themes')) setThemes((previous) => [...new Set([...previous, ...data.themes])])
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
      themes: themes.filter((item) => THEME_OPTIONS.includes(item)),
      description: description.trim(),
      coverImage: coverUrl.trim(),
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
                onChange={(event) => setCurrent(event.target.value)} placeholder="0" />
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

          <PillPicker label="Genre" variant="genre" options={GENRE_OPTIONS} selected={genre}
            popular={popular?.genre || DEFAULT_GENRE_PILLS} onToggle={toggleGenre} />
          <PillPicker label="Theme" variant="theme" options={THEME_OPTIONS} selected={themes}
            popular={popular?.themes || DEFAULT_THEME_PILLS}
            onToggle={(item) => {
              markEdited('themes')
              setThemes((previous) => (previous.includes(item)
                ? previous.filter((theme) => theme !== item)
                : [...previous, item]))
            }} />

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
const PIE_COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef']
const PIE_OTHER_COLOR = '#6f6880'

function pieSlicePath(cx, cy, r, start, end) {
  const x1 = cx + r * Math.sin(start)
  const y1 = cy - r * Math.cos(start)
  const x2 = cx + r * Math.sin(end)
  const y2 = cy - r * Math.cos(end)
  const largeArc = end - start > Math.PI ? 1 : 0
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`
}

// Builds pie slices from [name, count] pairs.
// fixedOrder: names that always keep the same color (e.g. statuses).
// Without fixedOrder, the biggest 7 get colors and the rest fold into one slice.
function buildSlices(counts, fixedOrder, extraGray, colorFor) {
  let slices
  if (fixedOrder) {
    slices = fixedOrder
      .map((name, index) => ({
        name,
        count: counts.get(name) || 0,
        color: colorFor?.[name] || PIE_COLORS[index % PIE_COLORS.length],
      }))
      .filter((slice) => slice.count > 0)
  } else {
    const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    slices = sorted.slice(0, PIE_COLORS.length)
      .map(([name, count], index) => ({ name, count, color: PIE_COLORS[index] }))
    const restCount = sorted.slice(PIE_COLORS.length).reduce((sum, [, count]) => sum + count, 0)
    if (restCount > 0) slices.push({ name: 'All others', count: restCount, color: PIE_OTHER_COLOR })
  }
  if (extraGray && extraGray.count > 0) slices.push({ ...extraGray, color: PIE_OTHER_COLOR })
  return slices
}

function countBy(entries, getValues) {
  const counts = new Map()
  entries.forEach((entry) => getValues(entry).forEach((value) => {
    counts.set(value, (counts.get(value) || 0) + 1)
  }))
  return counts
}

function PieChart({ title, slices, emptyText, note }) {
  const [active, setActive] = useState(null)
  const total = slices.reduce((sum, slice) => sum + slice.count, 0)
  const percent = (count) => Math.round((count / total) * 100)

  const shapes = slices.reduce((list, slice) => {
    const start = list.length ? list[list.length - 1].end : 0
    return [...list, { ...slice, start, end: start + (slice.count / total) * Math.PI * 2 }]
  }, [])

  return (
    <section className="mv-chart">
      <h2>{title}</h2>
      {total === 0 ? (
        <p className="mv-empty">{emptyText}</p>
      ) : (
        <div className="mv-panel mv-pie-layout">
          <svg className="mv-pie" viewBox="0 0 200 200" role="img"
            aria-label={`${title} chart: ${slices.map((slice) => `${slice.name} ${slice.count}`).join(', ')}`}>
            {shapes.map((slice) => {
              const props = {
                fill: slice.color,
                stroke: 'var(--mv-surface, #171421)',
                strokeWidth: 2,
                opacity: active && active !== slice.name ? 0.35 : 1,
                onMouseEnter: () => setActive(slice.name),
                onMouseLeave: () => setActive(null),
              }
              const label = <title>{`${slice.name}: ${slice.count} (${percent(slice.count)}%)`}</title>
              return shapes.length === 1
                ? <circle key={slice.name} cx="100" cy="100" r="96" {...props}>{label}</circle>
                : <path key={slice.name} d={pieSlicePath(100, 100, 96, slice.start, slice.end)} {...props}>{label}</path>
            })}
          </svg>
          <ul className="mv-pie-legend">
            {slices.map((slice) => (
              <li key={slice.name} className={active === slice.name ? 'active' : ''}
                onMouseEnter={() => setActive(slice.name)} onMouseLeave={() => setActive(null)}>
                <span className="mv-pie-swatch" style={{ background: slice.color }} />
                <span className="mv-pie-name">{slice.name}</span>
                <span className="mv-pie-value">{slice.count} · {percent(slice.count)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {note && <p className="mv-pie-note">{note}</p>}
    </section>
  )
}

// Rating meter (gauge), left to right from worst to best rating.
// Rating meter, styled like a speedometer: red -> amber -> yellow -> green,
// left to right from worst to best verdict, with a pointed needle.
const GAUGE_SEGMENTS = [
  { rating: 'Not For Me', color: '#e2462e' },
  { rating: 'TimePass', color: '#f08a24' },
  { rating: 'Recommended', color: '#f6b12c' },
  { rating: 'Masterpiece', color: '#7cbd5e' },
]
const GAUGE_CX = 160
const GAUGE_CY = 150
// The arc dips a little below the centre line on both sides (210° in total).
const GAUGE_START = -Math.PI / 12
const GAUGE_SWEEP = Math.PI + Math.PI / 6
const GAUGE_GAP = 0.018
// Each verdict band is drawn as 2 blocks, like the reference picture.
const GAUGE_BLOCKS = 2

// theta 0 = far left, PI = far right, going over the top.
function gaugePoint(r, theta) {
  return [GAUGE_CX - r * Math.cos(theta), GAUGE_CY - r * Math.sin(theta)]
}

function gaugeBandPath(inner, outer, from, to) {
  const [x1, y1] = gaugePoint(outer, from)
  const [x2, y2] = gaugePoint(outer, to)
  const [x3, y3] = gaugePoint(inner, to)
  const [x4, y4] = gaugePoint(inner, from)
  const large = to - from > Math.PI ? 1 : 0
  return `M ${x1} ${y1} A ${outer} ${outer} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`
}

function gaugeArcPath(r, from, to) {
  const [x1, y1] = gaugePoint(r, from)
  const [x2, y2] = gaugePoint(r, to)
  const large = to - from > Math.PI ? 1 : 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`
}

// Rotation (degrees) for a needle drawn pointing straight up.
function gaugeNeedleDegrees(theta) {
  return (theta * 180) / Math.PI - 90
}

function GaugeFace({ cx, cy, happy }) {
  return (
    <g className="mv-gauge-face" transform={`translate(${cx} ${cy})`}>
      <circle r="17" />
      {happy ? (
        <>
          <path d="M -9 -4 Q -6 -8 -3 -4" />
          <path d="M 3 -4 Q 6 -8 9 -4" />
          <path d="M -9 3 Q 0 15 9 3 Z" />
        </>
      ) : (
        <>
          <path d="M -9 -7 L -4 -4 L -9 -1" />
          <path d="M 9 -7 L 4 -4 L 9 -1" />
          <path d="M -8 10 Q 0 1 8 10 Z" />
        </>
      )}
    </g>
  )
}

function RatingGauge({ counts, unrated, vibeTags }) {
  const rated = GAUGE_SEGMENTS.reduce((sum, segment) => sum + (counts.get(segment.rating) || 0), 0)
  // Score: Not For Me = 1 ... Masterpiece = 4
  const average = rated > 0
    ? GAUGE_SEGMENTS.reduce((sum, segment, index) =>
      sum + (index + 1) * (counts.get(segment.rating) || 0), 0) / rated
    : null
  const step = GAUGE_SWEEP / GAUGE_SEGMENTS.length
  // 1.0 points at the middle of the first band, 4.0 at the middle of the last.
  const targetDegrees = average === null
    ? null
    : gaugeNeedleDegrees(GAUGE_START + step * (average - 0.5))
  const averageSegment = average === null ? null : GAUGE_SEGMENTS[Math.round(average) - 1]

  // Needle animation: it starts at the far left and sweeps to the average.
  // Later changes move it smoothly from where it is (CSS transition).
  const [shownDegrees, setShownDegrees] = useState(gaugeNeedleDegrees(GAUGE_START))
  useEffect(() => {
    if (targetDegrees === null) return undefined
    const frame = requestAnimationFrame(() => setShownDegrees(targetDegrees))
    return () => cancelAnimationFrame(frame)
  }, [targetDegrees])

  const blockStep = step / GAUGE_BLOCKS

  return (
    <section className="mv-chart mv-chart-wide">
      <h2>Ratings</h2>
      <div className="mv-panel mv-gauge-panel">
        <div className="mv-gauge-main">
        <svg className="mv-gauge" viewBox="0 0 320 222" role="img"
          aria-label={average === null
            ? 'Rating meter: no rated entries yet'
            : `Rating meter: average ${average.toFixed(1)} out of 4, ${averageSegment.rating}`}>
          <path d={gaugeArcPath(150, GAUGE_START - 0.32, GAUGE_START + GAUGE_SWEEP + 0.32)} className="mv-gauge-guide" />
          {GAUGE_SEGMENTS.map((segment, index) => {
            const count = counts.get(segment.rating) || 0
            return (
              <g key={segment.rating}>
                <title>{`${segment.rating}: ${count}`}</title>
                {Array.from({ length: GAUGE_BLOCKS }, (_, block) => {
                  const from = GAUGE_START + index * step + block * blockStep + GAUGE_GAP
                  const to = GAUGE_START + index * step + (block + 1) * blockStep - GAUGE_GAP
                  return <path key={block} d={gaugeBandPath(96, 140, from, to)} fill={segment.color} />
                })}
              </g>
            )
          })}
          <path d={gaugeArcPath(74, GAUGE_START + 0.12, GAUGE_START + GAUGE_SWEEP - 0.12)} className="mv-gauge-inner" />
          <GaugeFace cx={GAUGE_CX - 92} cy={GAUGE_CY + 52} happy={false} />
          <GaugeFace cx={GAUGE_CX + 92} cy={GAUGE_CY + 52} happy />
          {targetDegrees !== null && (
            <g className="mv-gauge-needle" style={{ transform: `rotate(${shownDegrees}deg)` }}>
              <polygon points={`${GAUGE_CX - 7},${GAUGE_CY} ${GAUGE_CX},${GAUGE_CY - 112} ${GAUGE_CX + 7},${GAUGE_CY}`} />
              <circle cx={GAUGE_CX} cy={GAUGE_CY} r="13" />
              <circle className="mv-gauge-hub-hole" cx={GAUGE_CX} cy={GAUGE_CY} r="5" />
            </g>
          )}
        </svg>
        <p className="mv-gauge-title">— AVERAGE RATING —</p>
        <p className="mv-gauge-value">
          {average === null
            ? 'No rated entries yet'
            : <><strong style={{ color: averageSegment.color }}>{averageSegment.rating}</strong> · {average.toFixed(1)} / 4</>}
        </p>
        </div>
        <div className="mv-gauge-side">
        <div className="mv-gauge-breakdown">
          {[...GAUGE_SEGMENTS].reverse().map((segment) => {
            const count = counts.get(segment.rating) || 0
            const share = rated > 0 ? Math.round((count / rated) * 100) : 0
            return (
              <div key={segment.rating} className="mv-gauge-row">
                <span className="mv-pie-swatch" style={{ background: segment.color }} />
                <span className="mv-gauge-row-name">{segment.rating}</span>
                <span className="mv-gauge-bar">
                  <span style={{ width: `${share}%`, background: segment.color }} />
                </span>
                <span className="mv-gauge-row-value" style={{ color: segment.color }}>
                  {share}% <small>({count})</small>
                </span>
              </div>
            )
          })}
        </div>
        <p className="mv-gauge-total">
          <strong>{rated}</strong> rated {rated === 1 ? 'entry' : 'entries'}
          {unrated > 0 && <> · {unrated} unrated</>}
        </p>
        {vibeTags.length > 0 && (
          <div className="mv-vibe">
            <p className="mv-vibe-title">VIBE TAGS</p>
            <div className="mv-vibe-tags">
              {vibeTags.map((tag) => (
                <span key={`${tag.kind}-${tag.name}`} className={`mv-vibe-tag mv-vibe-${tag.kind}`}
                  title={tag.kind === 'theme' ? 'Theme' : 'Genre'}>{tag.name} <b>{tag.percent}%</b></span>
              ))}
            </div>
            <p className="mv-vibe-legend">Light tags are genres, dark tags are themes.</p>
          </div>
        )}
        </div>
      </div>
    </section>
  )
}

// Same hues as the status badges on the cards (.status-* in index.css),
// a little stronger so the slices stand out on the dark panel.
const STATUS_CHART_COLORS = {
  Planned: '#4f86f7',
  'In Progress': '#9b6cf5',
  'On Hold': '#e0a530',
  Dropped: '#e8546e',
  Completed: '#2fbf7f',
}

function ThisMonth({ entries }) {
  const month = todayISO().slice(0, 7)
  const monthName = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  const { started, finished, units } = useMemo(() => {
    const inMonth = (date) => typeof date === 'string' && date.slice(0, 7) === month
    const perUnit = new Map()
    entries.forEach((entry) => {
      Object.entries(entry.activity?.[month] || {}).forEach(([unit, done]) => {
        if (done > 0) perUnit.set(unit, (perUnit.get(unit) || 0) + done)
      })
    })
    return {
      started: entries.filter((entry) => inMonth(entry.startDate)).length,
      finished: entries.filter((entry) => inMonth(entry.finishDate)).length,
      units: [...perUnit].sort((a, b) => b[1] - a[1]),
    }
  }, [entries, month])

  const largest = units.length ? units[0][1] : 0

  return (
    <section className="mv-section">
      <h2>This month <span className="mv-month-name">{monthName}</span></h2>
      <div className="mv-panel mv-month">
        <div className="mv-month-tiles">
          <div><span>Started</span><strong>{started}</strong></div>
          <div><span>Finished</span><strong>{finished}</strong></div>
        </div>
        <div className="mv-month-units">
          <p className="mv-month-label">WATCHED &amp; READ</p>
          {units.length === 0 ? (
            <p className="mv-month-empty">Nothing yet. Press +1 on a card and it will show here.</p>
          ) : units.map(([unit, count]) => (
            <div key={unit} className="mv-month-row">
              <span className="mv-month-row-name">{pluralUnit(unit)}</span>
              <span className="mv-gauge-bar"><span style={{ width: `${(count / largest) * 100}%` }} /></span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
      </div>
      <p className="mv-pie-note">
        Started and Finished use each card&apos;s Start and Finish Date. Episodes, chapters and pages
        are counted from progress you add this month.
      </p>
    </section>
  )
}

function DashboardCharts({ entries }) {
  const charts = useMemo(() => {
    const typeCounts = countBy(entries, (entry) => [entry.type])
    const statusCounts = countBy(entries, (entry) => [entry.status])
    const ratingCounts = countBy(entries, (entry) => (entry.rating ? [entry.rating] : []))
    const genreCounts = countBy(entries, (entry) => (Array.isArray(entry.genre) ? entry.genre : []))
    const unrated = entries.filter((entry) => !entry.rating).length
    const untagged = entries.filter((entry) => !Array.isArray(entry.genre) || entry.genre.length === 0).length
    return {
      type: buildSlices(typeCounts),
      status: buildSlices(statusCounts, STATUSES, null, STATUS_CHART_COLORS),
      ratingCounts,
      unrated,
      vibeTags: (() => {
        // 5 tags in total: the top 3 genres + top 2 themes among rated entries,
        // as % of rated entries. If one side has fewer, the other fills the gap.
        const ratedEntries = entries.filter((entry) => entry.rating)
        if (ratedEntries.length === 0) return []
        const top = (field, kind) => [...countBy(ratedEntries, (entry) => (Array.isArray(entry[field]) ? entry[field] : []))]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([name, count]) => ({ name, kind, count, percent: Math.round((count / ratedEntries.length) * 100) }))
        const genres = top('genre', 'genre')
        const themes = top('themes', 'theme')
        const themeCount = Math.min(themes.length, Math.max(2, 5 - genres.length))
        const genreCount = Math.min(genres.length, 5 - themeCount)
        return [...genres.slice(0, genreCount), ...themes.slice(0, Math.min(themes.length, 5 - genreCount))]
          .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      })(),
      genre: buildSlices(genreCounts),
      untagged,
      theme: buildSlices(countBy(entries, (entry) => (Array.isArray(entry.themes) ? entry.themes : []))),
      noTheme: entries.filter((entry) => !Array.isArray(entry.themes) || entry.themes.length === 0).length,
    }
  }, [entries])

  return (
    <div className="mv-section mv-chart-grid">
      <PieChart title="Types" slices={charts.type} emptyText="No entries yet." />
      <PieChart title="Status" slices={charts.status} emptyText="No entries yet." />
      <PieChart title="Genres" slices={charts.genre}
        emptyText="Add genres to your entries to see the genre chart."
        note={`An entry with more than one genre is counted in each of its genres.${charts.untagged > 0
          ? ` ${charts.untagged} ${charts.untagged === 1 ? 'entry has' : 'entries have'} no genre.`
          : ''}`} />
      <PieChart title="Themes" slices={charts.theme}
        emptyText="Add themes to your entries to see the theme chart."
        note={`An entry with more than one theme is counted in each of its themes.${charts.noTheme > 0
          ? ` ${charts.noTheme} ${charts.noTheme === 1 ? 'entry has' : 'entries have'} no theme.`
          : ''}`} />
      {/* Rating comes last, across the full width, so the 2-per-row charts never leave one alone. */}
      <RatingGauge counts={charts.ratingCounts} unrated={charts.unrated} vibeTags={charts.vibeTags} />
    </div>
  )
}

const RESUME_STATUSES = ['In Progress', 'On Hold', 'Dropped']

// Asks the user to pick In Progress, On Hold or Dropped for a Completed
// entry. Like the entry form, it does not close on outside click or Escape.
// Keeps Tab / Shift+Tab inside a dialog (same handling as the entry form).
function keepTabInside(event) {
  if (event.key !== 'Tab') return
  const controls = [...event.currentTarget.querySelectorAll('button, input, select, textarea')]
    .filter((control) => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length)
  const first = controls[0]
  const last = controls.at(-1)
  if (!first) return
  if (!controls.includes(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault()
    ;(event.shiftKey ? last : first).focus()
  }
}

function StatusChoiceDialog({ message, cancelLabel, onChoose, onCancel }) {
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const opener = document.activeElement
    dialog.showModal()
    cancelRef.current.focus()
    return () => {
      dialog.close()
      // Give focus back to the button that opened the popup (e.g. +1).
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  return (
    <dialog ref={dialogRef} className="mv-modal-backdrop mv-entry-dialog"
      aria-labelledby="status-choice-title" aria-describedby="status-choice-message"
      onCancel={(event) => event.preventDefault()} onKeyDown={keepTabInside}>
      <section className="mv-modal mv-choice-modal" role="alertdialog">
        <h2 id="status-choice-title">Choose a new status</h2>
        <p id="status-choice-message" className="mv-muted">{message}</p>
        <div className="mv-choice-actions">
          {RESUME_STATUSES.map((status) => (
            <button key={status} className="mv-button" type="button" onClick={() => onChoose(status)}>
              {status}
            </button>
          ))}
        </div>
        <button ref={cancelRef} className="mv-button mv-button-secondary mv-choice-cancel" type="button"
          onClick={onCancel}>
          {cancelLabel}
        </button>
      </section>
    </dialog>
  )
}

function Sidebar({ page, setPage, collapsed, onToggle, theme, onToggleTheme, onExport, onImport, view, onView }) {
  const importInput = useRef(null)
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

      <p className="mv-sidebar-label mv-sidebar-label-spaced">VIEW</p>
      <div className="mv-sidebar-tools mv-sidebar-view" role="group" aria-label="Entries view">
        {[['cards', '/Cards View Icon.png', 'Cards'], ['table', '/Table View Icon.png', 'Table']].map(([value, icon, label]) => (
          <button key={value} type="button" aria-pressed={view === value} aria-label={`${label} view`}
            className={`mv-nav-link ${page === 'entries' && view === value ? 'active' : ''}`}
            onClick={() => onView(value)}
            title={collapsed ? `${label} view` : `Show All Entries as ${label.toLowerCase()}`}>
            <img src={icon} alt="" className="mv-nav-icon" />
            <span className="mv-nav-text">{label}</span>
          </button>
        ))}
      </div>

      <p className="mv-sidebar-label mv-sidebar-label-spaced">SETTINGS</p>
      <div className="mv-sidebar-tools">
        <button className="mv-nav-link" type="button" onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          title={collapsed ? (theme === 'dark' ? 'Light mode' : 'Dark mode') : ''}>
          <img src={theme === 'dark' ? '/Light Mode Icon.png' : '/Dark Mode Icon.png'} alt="" className="mv-nav-icon" />
          <span className="mv-nav-text">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <button className="mv-nav-link" type="button" onClick={onExport} aria-label="Export backup"
          title={collapsed ? 'Export backup' : 'Download all entries as a backup file'}>
          <img src="/Export Icon.png" alt="" className="mv-nav-icon" />
          <span className="mv-nav-text">Export backup</span>
        </button>
        <button className="mv-nav-link" type="button" onClick={() => importInput.current?.click()}
          aria-label="Import backup"
          title={collapsed ? 'Import backup' : 'Load entries from a backup file'}>
          <img src="/Import Icon.png" alt="" className="mv-nav-icon" />
          <span className="mv-nav-text">Import backup</span>
        </button>
        <input ref={importInput} type="file" accept="application/json,.json" hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onImport(file)
            event.target.value = ''
          }} />
      </div>

      <div className="mv-sidebar-footer">Media Vault</div>
    </aside>
  )
}

const VIEW_KEY = 'mediaVaultView'

// Table columns that can be sorted by clicking the header, mapped to Sort by values.
const TABLE_SORTS = { title: 'title', rating: 'rating', updated: 'updated', added: 'newest' }

function EntryTable({ entries, sortBy, onSort, onProgress, onEdit, onDelete }) {
  const header = (label, key) => {
    const sortKey = TABLE_SORTS[key]
    const active = sortKey && sortBy === sortKey
    return (
      <th scope="col" aria-sort={active ? 'descending' : undefined}>
        {sortKey ? (
          <button type="button" className={`mv-th-sort ${active ? 'active' : ''}`} onClick={() => onSort(sortKey)}>
            {label}{active ? ' ▾' : ''}
          </button>
        ) : label}
      </th>
    )
  }
  const shortDate = (value) => (value ? formatDate(value) : '—')
  return (
    <div className="mv-table-wrap">
      <table className="mv-table">
        <thead>
          <tr>
            <th scope="col" className="mv-table-num">#</th>
            <th scope="col"><span className="mv-visually-hidden">Cover</span></th>
            {header('Title', 'title')}
            {header('Status', null)}
            {header('Progress', null)}
            {header('Rating', 'rating')}
            {header('Genres', null)}
            {header('Themes', null)}
            {header('Started', null)}
            {header('Finished', null)}
            {header('Updated', 'updated')}
            <th scope="col"><span className="mv-visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, index) => {
            const statusSlug = entry.status.toLowerCase().replaceAll(' ', '-')
            const percentage = entry.totalProgress > 0
              ? Math.min(100, Math.round(((entry.currentProgress ?? 0) / entry.totalProgress) * 100))
              : null
            const current = entry.currentProgress ?? 0
            // Same rules as the card buttons.
            const lockedCompleted = entry.status === 'Completed' &&
              entry.totalProgress !== null && entry.currentProgress !== entry.totalProgress
            const unit = entry.progressUnit || 'Unit'
            return (
              <tr key={entry.id}>
                <td className="mv-table-num">{index + 1}</td>
                <td className="mv-table-cover">
                  <CoverImage key={entry.coverImage} className="mv-table-thumb" url={entry.coverImage} alt="" />
                </td>
                <td className="mv-table-title">
                  <strong>{entry.title}</strong>
                  <small>{entry.type}</small>
                </td>
                <td><span className={`mv-status status-${statusSlug}`}>{entry.status}</span></td>
                <td className="mv-table-progress">
                  <span>{formatProgress(entry)}{percentage !== null && ` · ${percentage}%`}</span>
                  {percentage !== null && (
                    <span className="mv-progress-track">
                      <span className={`mv-progress-fill fill-${statusSlug}`} style={{ width: `${percentage}%` }} />
                    </span>
                  )}
                  <span className="mv-table-steps">
                    <button className="mv-button mv-button-secondary" type="button"
                      aria-label={`Remove 1 ${unit} from ${entry.title}`}
                      disabled={entry.currentProgress === null || current <= 0 || lockedCompleted}
                      onClick={() => onProgress(entry.id, current - 1)}>−1</button>
                    <button className="mv-button" type="button"
                      aria-label={`Add 1 ${unit} to ${entry.title}`}
                      disabled={lockedCompleted || (entry.totalProgress !== null && current >= entry.totalProgress)}
                      onClick={() => onProgress(entry.id, current + 1)}>+1</button>
                  </span>
                </td>
                <td>{entry.rating || <span className="mv-table-empty">Unrated</span>}</td>
                <td className="mv-table-genres">{entry.genre?.length ? entry.genre.join(', ') : '—'}</td>
                <td className="mv-table-genres">{entry.themes?.length ? entry.themes.join(', ') : '—'}</td>
                <td className="mv-table-date">{shortDate(entry.startDate)}</td>
                <td className="mv-table-date">{shortDate(entry.finishDate)}</td>
                <td className="mv-table-date">
                  {formatDate(new Date(entry.updatedAt || entry.createdAt).toISOString().slice(0, 10))}
                </td>
                <td className="mv-table-actions">
                  <button className="mv-button mv-button-secondary" type="button"
                    onClick={(event) => onEdit(event.currentTarget, entry)}>Edit</button>
                  <button className="mv-button mv-button-danger" type="button"
                    onClick={() => onDelete(entry.id)}>Delete</button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function loadView() {
  try {
    return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards'
  } catch {
    return 'cards'
  }
}

const THEME_KEY = 'mediaVaultTheme'
const SORT_OPTIONS = [
  ['newest', 'Newest added'],
  ['oldest', 'Oldest added'],
  ['updated', 'Recently updated'],
  ['rating', 'Rating (best first)'],
  ['title', 'Title (A–Z)'],
]

function sortEntries(list, sortBy) {
  const added = (entry) => new Date(entry.createdAt).getTime() || 0
  const updated = (entry) => new Date(entry.updatedAt || entry.createdAt).getTime() || 0
  // Masterpiece first, unrated last.
  const ratingRank = (entry) => (entry.rating ? RATINGS.indexOf(entry.rating) : RATINGS.length)
  const sorted = [...list]
  if (sortBy === 'oldest') return sorted.sort((a, b) => added(a) - added(b))
  if (sortBy === 'updated') return sorted.sort((a, b) => updated(b) - updated(a))
  if (sortBy === 'rating') return sorted.sort((a, b) => ratingRank(a) - ratingRank(b) || added(b) - added(a))
  if (sortBy === 'title') return sorted.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }))
  return sorted.sort((a, b) => added(b) - added(a))
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export default function App() {
  const [library, setLibrary] = useState(loadLibrary)
  const latestLibrary = useRef(library)
  const { entries, rejected, unreadable } = library
  const [theme, setTheme] = useState(loadTheme)
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState('dashboard')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const formOpener = useRef(null)
  const createButton = useRef(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [ratingFilter, setRatingFilter] = useState('All')
  const [genreFilter, setGenreFilter] = useState('All')
  const [themeFilter, setThemeFilter] = useState('All')
  const [startYearFilter, setStartYearFilter] = useState('All')
  const [finishYearFilter, setFinishYearFilter] = useState('All')
  const [showMoreFilters, setShowMoreFilters] = useState(false)
  const [view, setView] = useState(loadView)
  const popularPills = useMemo(() => ({
    genre: popularNames(entries, 'genre', DEFAULT_GENRE_PILLS, GENRE_OPTIONS),
    themes: popularNames(entries, 'themes', DEFAULT_THEME_PILLS, THEME_OPTIONS),
  }), [entries])
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [statusChoice, setStatusChoice] = useState(null)

  useLayoutEffect(() => {
    const opener = formOpener.current
    if (isCreateOpen || !opener) return

    const button = opener.isConnected ? opener : createButton.current
    button?.focus()
    formOpener.current = null
  }, [isCreateOpen])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Theme still works for this visit.
    }
  }, [theme])

  const sortedEntries = useMemo(() => sortEntries(entries, 'newest'), [entries])

  const visibleEntries = useMemo(() => sortEntries(entries, sortBy).filter((entry) => {
    const matchesSearch = `${entry.title} ${entry.genre} ${entry.themes || ''} ${entry.description}`
      .toLowerCase().includes(search.toLowerCase())
    const matchesType = typeFilter === 'All' || entry.type === typeFilter
    const matchesStatus = statusFilter === 'All' || entry.status === statusFilter
    const matchesRating = ratingFilter === 'All' ||
      (ratingFilter === 'Unrated' ? !entry.rating : entry.rating === ratingFilter)
    const matchesGenre = genreFilter === 'All' || entry.genre?.includes(genreFilter)
    const matchesTheme = themeFilter === 'All' || entry.themes?.includes(themeFilter)
    const matchesStartYear = startYearFilter === 'All' || entry.startDate?.slice(0, 4) === startYearFilter
    const matchesFinishYear = finishYearFilter === 'All' || entry.finishDate?.slice(0, 4) === finishYearFilter
    return matchesSearch && matchesType && matchesStatus && matchesRating &&
      matchesGenre && matchesTheme && matchesStartYear && matchesFinishYear
  }), [entries, sortBy, search, typeFilter, statusFilter, ratingFilter,
    genreFilter, themeFilter, startYearFilter, finishYearFilter])

  // Years that actually appear on cards, newest first, for the year filters.
  const entryYears = useMemo(() => {
    const years = (field) => [...new Set(entries.map((entry) => entry[field]?.slice(0, 4))
      .filter((year) => /^\d{4}$/.test(year || '')))].sort().reverse()
    return { start: years('startDate'), finish: years('finishDate') }
  }, [entries])

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view)
    } catch {
      // The view still works for this visit.
    }
  }, [view])

  // Filters that are on, shown as chips that can be removed one by one.
  const activeFilters = [
    search && ['Search', `"${search}"`, () => setSearch('')],
    typeFilter !== 'All' && ['Type', typeFilter, () => setTypeFilter('All')],
    statusFilter !== 'All' && ['Status', statusFilter, () => setStatusFilter('All')],
    ratingFilter !== 'All' && ['Rating', ratingFilter, () => setRatingFilter('All')],
    genreFilter !== 'All' && ['Genre', genreFilter, () => setGenreFilter('All')],
    themeFilter !== 'All' && ['Theme', themeFilter, () => setThemeFilter('All')],
    startYearFilter !== 'All' && ['Started', startYearFilter, () => setStartYearFilter('All')],
    finishYearFilter !== 'All' && ['Finished', finishYearFilter, () => setFinishYearFilter('All')],
  ].filter(Boolean)

  function clearFilters() {
    setSearch('')
    setTypeFilter('All')
    setStatusFilter('All')
    setRatingFilter('All')
    setGenreFilter('All')
    setThemeFilter('All')
    setStartYearFilter('All')
    setFinishYearFilter('All')
    setSortBy('newest')
  }

  const stats = useMemo(() => ({
    total: entries.length,
    completed: entries.filter((entry) => entry.status === 'Completed').length,
    inProgress: entries.filter((entry) => entry.status === 'In Progress').length,
    planned: entries.filter((entry) => entry.status === 'Planned').length,
    onHold: entries.filter((entry) => entry.status === 'On Hold').length,
    dropped: entries.filter((entry) => entry.status === 'Dropped').length,
  }), [entries])

  function commitEntries(update, stamp = true) {
    const current = latestLibrary.current
    try {
      if (localStorage.getItem(STORAGE_KEY) !== current.stored) {
        return 'The saved library changed in another tab. Copy any unsaved edits, then reload before saving.'
      }

      const updated = update(current.entries)
      const entries = stamp ? stampChanges(current.entries, updated) : updated
      const stored = JSON.stringify([...entries, ...current.rejected])

      if (current.unreadable && current.stored !== null) {
        const recoveryKey = `${STORAGE_KEY}:recovery`
        const existingRecovery = localStorage.getItem(recoveryKey)
        if (existingRecovery !== current.stored) {
          const key = existingRecovery === null ? recoveryKey : `${recoveryKey}:${crypto.randomUUID()}`
          localStorage.setItem(key, current.stored)
        }
      }

      localStorage.setItem(STORAGE_KEY, stored)
      const saved = { entries, rejected: current.rejected, stored }
      latestLibrary.current = saved
      setLibrary(saved)
    } catch (error) {
      console.error('Could not save MediaVault entries:', error)
      return 'Could not save the library. Check that browser storage is available and has space, then try again.'
    }
  }

  function setEntries(update) {
    const error = commitEntries(update)
    if (error) window.alert(error)
    return !error
  }

  function exportBackup() {
    const data = JSON.stringify({
      app: 'MediaVault',
      version: 1,
      exportedAt: new Date().toISOString(),
      entries,
    }, null, 2)
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `mediavault-backup-${todayISO()}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  async function importBackup(file) {
    try {
      const parsed = JSON.parse(await file.text())
      const list = Array.isArray(parsed) ? parsed : parsed?.entries
      if (!Array.isArray(list)) throw new Error('No entries were found in this file.')
      const validEntries = normalizeEntries(list)
      if (validEntries.length === 0) throw new Error('No valid entries were found in this file.')

      const current = latestLibrary.current.entries
      const existingIds = new Set(current.map((entry) => entry.id))
      const idsByTitle = new Map()
      for (const entry of current) {
        const key = entryTitleKey(entry)
        if (!idsByTitle.has(key)) idsByTitle.set(key, new Set())
        idsByTitle.get(key).add(entry.id)
      }

      const importedIds = new Set()
      const importedTitles = new Set()
      const imported = validEntries.filter((entry) => {
        const key = entryTitleKey(entry)
        const matchingIds = idsByTitle.get(key)
        const conflictsWithLibrary = matchingIds &&
          (matchingIds.size > 1 || !matchingIds.has(entry.id))
        if (conflictsWithLibrary || importedIds.has(entry.id) || importedTitles.has(key)) return false
        importedIds.add(entry.id)
        importedTitles.add(key)
        return true
      })

      const duplicates = validEntries.length - imported.length
      const broken = list.length - validEntries.length
      const duplicateSummary = `${duplicates} duplicate ${duplicates === 1 ? 'entry will' : 'entries will'} be skipped.`
      if (imported.length === 0) {
        window.alert('No entries imported. Every valid entry in this backup is a duplicate.')
        return
      }

      const replaced = imported.filter((entry) => existingIds.has(entry.id)).length
      const message = [
        `Import ${imported.length} ${imported.length === 1 ? 'entry' : 'entries'} from this backup?`,
        `${imported.length - replaced} new, ${replaced} will replace the same entry in your library.`,
        duplicates ? duplicateSummary : '',
        broken ? `${broken} broken ${broken === 1 ? 'entry' : 'entries'} will be skipped.` : '',
        'All your other entries stay as they are.',
      ].filter(Boolean).join('\n')
      if (!window.confirm(message)) return

      // Keep the dates from the backup.
      const saveError = commitEntries((previous) => [
        ...imported, ...previous.filter((entry) => !importedIds.has(entry.id)),
      ], false)
      if (saveError) window.alert(saveError)
    } catch (importError) {
      window.alert(`Could not import this file. ${importError instanceof SyntaxError
        ? 'It is not a valid backup file.'
        : importError.message}`)
    }
  }

  function openForm(opener, entry = null) {
    formOpener.current = opener
    setEditingEntry(entry)
    setIsCreateOpen(true)
  }

  function closeForm() {
    setIsCreateOpen(false)
    setEditingEntry(null)
  }

  function saveEntry(values) {
    const key = entryTitleKey(values)
    const duplicate = latestLibrary.current.entries.some((entry) =>
      entry.id !== editingEntry?.id &&
      entryTitleKey(entry) === key,
    )
    if (duplicate) return 'An entry with this title and type already exists.'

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

    const entryValues = { ...values, status, currentProgress }
    const saveError = commitEntries((previous) => editingEntry
      ? previous.map((entry) => entry.id === editingEntry.id ? { ...entry, ...entryValues } : entry)
      : [{ ...entryValues, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...previous])
    if (saveError) return saveError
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
      setStatusChoice({
        message: `"${entry.title}" is Completed. Choose a new status to lower its progress.`,
        cancelLabel: 'Keep Completed',
        onChoose: (status) => setEntries((previous) => previous.map((item) => item.id === id
          ? { ...item, currentProgress: nextProgress, status }
          : item)),
        onCancel: () => {},
      })
      return
    }

    if (entry.totalProgress !== null && nextProgress > entry.totalProgress) return
    const reachesTotal = entry.totalProgress !== null && nextProgress === entry.totalProgress

    // Progress on a Planned entry means it has started: ask for the new status.
    if (entry.status === 'Planned' && nextProgress > (entry.currentProgress ?? 0) && !reachesTotal) {
      setStatusChoice({
        message: `You started "${entry.title}". Choose its new status.`,
        cancelLabel: 'Cancel',
        onChoose: (status) => setEntries((previous) => previous.map((item) => item.id === id
          ? { ...item, currentProgress: nextProgress, status }
          : item)),
        onCancel: () => {},
      })
      return
    }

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
      const applyTotal = (status) => setEntries((previous) => previous.map((item) => item.id === id
        ? { ...item, totalProgress: nextTotal, status }
        : item))
      setStatusChoice({
        message: `The new total (${nextTotal}) is greater than the current progress (${current}). Choose a new status for "${entry.title}".`,
        cancelLabel: 'Keep Completed (progress locked)',
        onChoose: applyTotal,
        onCancel: () => applyTotal('Completed'),
      })
      return true
    }

    const isNowComplete = nextTotal !== null && current === nextTotal
    return setEntries((previous) => previous.map((item) => item.id === id
      ? {
          ...item,
          totalProgress: nextTotal,
          status: isNowComplete ? 'Completed' : item.status,
        }
      : item))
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
        theme={theme}
        onToggleTheme={() => setTheme((previous) => (previous === 'dark' ? 'light' : 'dark'))}
        onExport={exportBackup}
        onImport={importBackup}
        view={view}
        onView={(value) => { setView(value); setPage('entries') }}
      />
      <main className="mv-main">
        <header className="mv-topbar">
          <div>
            <span className="mv-eyebrow">YOUR PERSONAL LIBRARY</span>
            <h1>{pageTitle}</h1>
          </div>
          <button ref={createButton} className="mv-button" type="button"
            onClick={(event) => openForm(event.currentTarget)}>
            + Create entry
          </button>
        </header>

        {unreadable && <p className="mv-error" role="status">The saved library could not be read. The original data has been kept.</p>}
        {rejected.length > 0 && (
          <p className="mv-note" role="status">
            {rejected.length === 1 ? 'One saved entry could not be loaded and was kept for recovery.'
              : `${rejected.length} saved entries could not be loaded and were kept for recovery.`}
          </p>
        )}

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
            {entries.length > 0 && <ThisMonth entries={entries} />}
            <section className="mv-section">
              <h2>Recently added</h2>
              <div className="mv-card-grid">
                {/* An even count (up to 6) so the 2-per-row grid never ends with a lone card. */}
                {sortedEntries.slice(0, Math.min(6, sortedEntries.length) - (Math.min(6, sortedEntries.length) > 1 && Math.min(6, sortedEntries.length) % 2 ? 1 : 0)).map((entry) => (
                  <EntryCard key={entry.id} entry={entry} onProgress={changeProgress}
                    onStatus={changeStatus} onTotal={changeTotal} onRating={(id, rating) =>
                      setEntries((previous) => previous.map((item) => item.id === id ? { ...item, rating } : item))}
                    onDelete={deleteEntry} onEdit={openForm} />
                ))}
              </div>
              {entries.length === 0 && <p className="mv-empty">Your library is empty. Create your first entry.</p>}
            </section>
            {entries.length > 0 && <DashboardCharts entries={entries} />}
          </>
        )}

        {page !== 'dashboard' && (
          <section className="mv-section">
            <div className="mv-library-toolbar">
              <div>
                <h2>{pageTitle} library</h2>
                <p className="mv-filter-summary" aria-live="polite">
                  {activeFilters.length === 0
                    ? <>Showing all <b>{entries.length}</b> {entries.length === 1 ? 'entry' : 'entries'}</>
                    : <>Showing <b>{visibleEntries.length}</b> of <b>{entries.length}</b> entries
                      {' '}· {activeFilters.length} {activeFilters.length === 1 ? 'filter' : 'filters'} on</>}
                </p>
              </div>
              <input className="mv-search" type="search" value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search titles, genres, themes, descriptions..." />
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
              <label>Sort by
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <button className="mv-button mv-button-secondary" type="button"
                aria-expanded={showMoreFilters} onClick={() => setShowMoreFilters((open) => !open)}>
                {showMoreFilters ? 'Fewer filters' : 'More filters'}
              </button>
              <button className="mv-button mv-button-secondary" type="button" onClick={clearFilters}>
                Clear filters
              </button>
              {showMoreFilters && (
                <div className="mv-filters-more">
                  <label>Genre
                    <select value={genreFilter} onChange={(event) => setGenreFilter(event.target.value)}>
                      <option>All</option>
                      {GENRE_OPTIONS.map((genre) => <option key={genre}>{genre}</option>)}
                    </select>
                  </label>
                  <label>Theme
                    <select value={themeFilter} onChange={(event) => setThemeFilter(event.target.value)}>
                      <option>All</option>
                      {THEME_OPTIONS.map((theme) => <option key={theme}>{theme}</option>)}
                    </select>
                  </label>
                  <label>Started in
                    <select value={startYearFilter} onChange={(event) => setStartYearFilter(event.target.value)}>
                      <option>All</option>
                      {entryYears.start.map((year) => <option key={year}>{year}</option>)}
                    </select>
                  </label>
                  <label>Finished in
                    <select value={finishYearFilter} onChange={(event) => setFinishYearFilter(event.target.value)}>
                      <option>All</option>
                      {entryYears.finish.map((year) => <option key={year}>{year}</option>)}
                    </select>
                  </label>
                </div>
              )}
            </div>
            {activeFilters.length > 0 && (
              <div className="mv-active-filters">
                {activeFilters.map(([label, value, remove]) => (
                  <button key={label} type="button" className="mv-filter-chip" onClick={remove}
                    aria-label={`Remove filter ${label}: ${value}`}>
                    <span>{label}:</span> {value} <b aria-hidden="true">×</b>
                  </button>
                ))}
              </div>
            )}
            {view === 'table' ? (
              visibleEntries.length > 0 && (
                <EntryTable entries={visibleEntries} sortBy={sortBy} onSort={setSortBy}
                  onProgress={changeProgress} onEdit={openForm} onDelete={deleteEntry} />
              )
            ) : (
              <div className="mv-card-grid">
                {visibleEntries.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} onProgress={changeProgress}
                    onStatus={changeStatus} onTotal={changeTotal}
                    onRating={(id, rating) => setEntries((previous) =>
                      previous.map((item) => item.id === id ? { ...item, rating } : item))}
                    onDelete={deleteEntry}
                    onEdit={openForm} />
                ))}
              </div>
            )}
            {visibleEntries.length === 0 && <p className="mv-empty">No entries match these filters.</p>}
          </section>
        )}
      </main>

      {(isCreateOpen || editingEntry) && (
        <EntryForm key={editingEntry?.id || 'new-entry'} initialEntry={editingEntry}
          onSubmit={saveEntry} onBack={closeForm} popular={popularPills} />
      )}

      {statusChoice && (
        <StatusChoiceDialog
          message={statusChoice.message}
          cancelLabel={statusChoice.cancelLabel}
          onChoose={(status) => { statusChoice.onChoose(status); setStatusChoice(null) }}
          onCancel={() => { statusChoice.onCancel(); setStatusChoice(null) }}
        />
      )}
    </div>
  )
}
