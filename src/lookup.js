import { GENRE_OPTIONS, THEME_OPTIONS } from './model.js'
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


export { COVER_MAX_WIDTH, COVER_MAX_HEIGHT, COVER_QUALITY, MAX_SAVED_COVER_CHARS, readFileAsDataUrl, compressCover, ANILIST_ANIME_TYPES, ANILIST_MANGA_TYPES, TV_TYPES, MOVIE_TYPES, OMDB_API_KEY, OPEN_LIBRARY_TYPES, lookupSourceFor, LOOKUP_SOURCE_NAMES, ANILIST_QUERY, htmlToText, searchAniList, searchOpenLibrary, matchGenres, searchJikan, searchTvmaze, searchOmdb, searchLookup }
