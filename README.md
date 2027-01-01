# Media Vault

A personal tracker for shows, films, books, manga, and other media. Built with React and Vite.

## Features

- Dashboard with active entries, recent entries, and monthly activity
- Library cards and a sortable table with search and filters
- Progress, status, ratings, dates, genres, themes, and covers
- Metadata suggestions from AniList, MyAnimeList, Open Library, and TVmaze
- Optional IMDb suggestions through OMDb
- Statistics for types, statuses, genres, themes, and ratings
- Local storage and JSON backups
- Dark Theme: black surfaces with light green details and red accents

## Run locally

Use a current Node.js release supported by Vite.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. For optional OMDb suggestions, copy `.env.example` to `.env` and set `VITE_OMDB_API_KEY`. Restart the development server afterward.

## Checks

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Browser tests launch a separate Vite server on port 4173. Production output is written to `dist/`. Use `npm run preview` to preview it locally.

To refresh the dashboard screenshot while the development server is running, run `npm run docs:screenshot`. The script writes `docs/dashboard.png`.

## Storage and backups

The library is stored in the current browser. Export a JSON backup before clearing browser data or changing devices.

Use **Import backup** to restore entries from an exported JSON file.

## Source layout

- `src/model.js` contains entry definitions, dates, and progress rules.
- `src/lookup.js` contains metadata searches and cover processing.
- `src/EntryForm.jsx`, `src/EntryCard.jsx`, and `src/PinGrid.jsx` provide entry interactions.
- `src/WorkspaceUI.jsx` contains navigation and the table.
- `src/MonthActivity.jsx` and `src/DashboardCharts.jsx` contain activity and statistics views.
- `tests/` contains unit tests and `e2e/` contains browser tests.

See [SPECIFICATION.md](./SPECIFICATION.md) for the original product requirements.
