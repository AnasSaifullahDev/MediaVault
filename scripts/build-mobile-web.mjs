import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))

// Package the current UI and styles into an offline document for Android.
const result = await build({
  configFile: false,
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [react()],
  build: {
    write: false,
    cssCodeSplit: false,
    lib: { entry: path.resolve('src/main.jsx'), name: 'MediaVault', formats: ['iife'] },
  },
})
const output = (Array.isArray(result) ? result[0] : result).output
let js = output.filter((item) => item.type === 'chunk').map((item) => item.code).join('\n')
let css = output.filter((item) => item.type === 'asset' && item.fileName.endsWith('.css'))
  .map((item) => String(item.source)).join('\n')
// Vite's CSS minifier emits Media Queries Level 4 range syntax. Older Android
// WebViews ignore those queries, leaving the desktop sidebar visible and its
// collapse rules inactive. Use the equivalent, widely supported syntax.
css = css.replace(/\(width\s*<=\s*([\d.]+px)\)/g, '(max-width: $1)')
  .replace(/\(width\s*>=\s*([\d.]+px)\)/g, '(min-width: $1)')
for (const name of await readdir('public')) {
  if (!/\.(png|svg|jpg|webp)$/i.test(name)) continue
  const mime = name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.jpg') ? 'image/jpeg' : name.endsWith('.webp') ? 'image/webp' : 'image/png'
  const bytes = await readFile(path.join('public', name))
  const uri = `data:${mime};base64,${bytes.toString('base64')}`
  for (const ref of new Set(['/' + name, '/' + encodeURIComponent(name)])) {
    js = js.split(ref).join(uri)
    css = css.split(ref).join(uri)
  }
}
const bridge = `
(() => {
  const blobs = new Map();
  const create = URL.createObjectURL.bind(URL);
  const revoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (blob) => { const url = create(blob); blobs.set(url, blob); return url; };
  URL.revokeObjectURL = (url) => { blobs.delete(url); revoke(url); };
  window.__mediaVaultBack = () => {
    const dialog = document.querySelector('dialog[open]');
    if (dialog) { dialog.dispatchEvent(new Event('cancel', { cancelable: true })); return; }
    const home = document.querySelector('.mv-bottom-nav button');
    if (home && home.getAttribute('aria-current') !== 'page') { home.click(); return; }
    window.ReactNativeWebView?.postMessage(JSON.stringify({ type: 'exit' }));
  };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    const blob = blobs.get(this.href);
    if (this.download && blob && window.ReactNativeWebView) {
      const name = this.download;
      blob.text().then((text) => window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'export', name, text })));
      return;
    }
    return click.call(this);
  };
})();
`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>${css}</style></head><body><div id="root"></div>
<script>${bridge}</script><script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
await writeFile('mobile/web-content.js', 'export default ' + JSON.stringify(html) + ';\n')
console.log('Generated mobile/web-content.js from the current repo UI.')
