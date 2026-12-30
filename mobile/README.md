# MediaVault Android

The Android app uses a React Native shell with the repository's React UI and CSS bundled locally in a WebView. It uses the same screens, components and styling as the responsive web app. No hosted website is required.

## Development

Install dependencies in the repository root and in `mobile/`. From `mobile/` run

```powershell
npm.cmd run prepare:web
npm.cmd start
```

`prepare:web` generates the ignored `web-content.js` from the current repository UI. Run it after changing the web UI or shared logic and before rebuilding Android. The start and Android npm scripts run it automatically.

## Build locally

Install a compatible JDK and Android SDK. From `mobile/` run

```powershell
npm.cmd run prepare:web
npx.cmd expo prebuild --platform android
Set-Location android
.\gradlew.bat assembleRelease
```

The release APK is under `android/app/build/outputs/apk/release/`. The local test APK in `builds/` is ARM64 and debug-signed. For Play Store distribution, configure a private upload keystore and build a signed AAB with `bundleRelease`. Keep the key and passwords out of Git. Google charges a developer registration fee.

## Data

The app uses WebView local storage. Existing data from the earlier SQLite-based test app is copied on first launch when available. The phone and website have separate storage. Use the app's import and export backup controls to transfer data.

## UI check

After generating the bundle, run `node scripts/check-mobile-ui.mjs` from the repository root. This checks the mobile layout, palette, entry creation, persistence and theme in Chromium. It expects the repository's Playwright browser cache in `.browser-cache/`.
