# Media Vault

A personal tracker for shows, films, books, manga, and other media. Built with React and Vite.

## Features

- Dashboard with active entries, recent entries, and monthly activity
- Library cards and a sortable table with search and filters
- Progress, status, ratings, dates, genres, themes, and covers
- Metadata suggestions from AniList, MyAnimeList, Open Library, and TVmaze
- Optional IMDb suggestions through OMDb
- Statistics for types, statuses, genres, themes, and ratings
- Local storage, JSON backups, and optional cloud folder sync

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

## Storage and sync

The library is stored in the current browser. Export a JSON backup before clearing browser data or changing devices.

For manual sync, open **Sync** in a supported desktop browser and create or connect a JSON file in a folder managed by OneDrive, Dropbox, or another cloud sync service. On each device, wait for the folder to finish syncing before choosing **Sync now**. Reconnect the file after reopening the app. Concurrent changes to the same entry require a choice. Canceling leaves both libraries unchanged. Keep a separate backup and avoid syncing both devices simultaneously.

## Source layout

- `src/model.js` contains entry definitions, dates, and progress rules.
- `src/lookup.js` contains metadata searches and cover processing.
- `src/EntryForm.jsx`, `src/EntryCard.jsx`, and `src/PinGrid.jsx` provide entry interactions.
- `src/WorkspaceUI.jsx` contains navigation and the table.
- `src/MonthActivity.jsx` and `src/DashboardCharts.jsx` contain activity and statistics views.
- `src/fileSync.js` and `src/FileSyncPanel.jsx` implement manual file sync.
- `tests/` contains unit tests and `e2e/` contains browser tests.

See [SPECIFICATION.md](./SPECIFICATION.md) for the original product requirements.