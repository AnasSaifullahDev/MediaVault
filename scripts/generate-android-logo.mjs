import { readFile, mkdir, writeFile, unlink } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

process.env.PLAYWRIGHT_BROWSERS_PATH = fileURLToPath(new URL('../.browser-cache', import.meta.url))
const { chromium } = await import('@playwright/test')
const svg = await readFile(new URL('../public/media-vault-icon.svg', import.meta.url), 'utf8')
const root = fileURLToPath(new URL('../', import.meta.url))
const resources = path.join(root, 'mobile/android/app/src/main/res/drawable-nodpi')
await mkdir(resources, { recursive: true })
const browser = await chromium.launch({ headless: true })
try {
  async function render(size, foreground) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(`<style>
      html,body { margin:0; width:100%; height:100%; }
      .icon { width:100%; height:100%; display:grid; place-items:center;
        ${foreground ? '' : 'background:#ffffff; border-radius:22%;'} }
      svg { display:block; width:${foreground ? '85%' : '92%'}; height:auto; }
    </style><div class="icon">${svg}</div>`)
    const png = await page.screenshot({ omitBackground: true })
    await page.close()
    return png
  }
  const logo = await render(1024, false)
  await writeFile(path.join(root, 'mobile/assets/mediavault-logo.png'), logo)
  await writeFile(path.join(resources, 'mediavault_launcher.png'), await render(512, false))
  const foreground = await render(432, true)
  await writeFile(path.join(resources, 'mediavault_foreground.png'), foreground)
  await writeFile(path.join(root, 'mobile/assets/mediavault-foreground.png'), foreground)
  for (const [density, size] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
    const dir = path.join(root, 'mobile/android/app/src/main/res', `mipmap-${density}`)
    await mkdir(dir, { recursive: true })
    await writeFile(path.join(dir, 'ic_launcher.png'), await render(size, false))
    await writeFile(path.join(dir, 'ic_launcher_foreground.png'), await render(size * 2, true))
    // Remove the superseded launcher files so Android cannot select the old icon.
    for (const name of ['ic_launcher.webp', 'ic_launcher_foreground.webp']) {
      await unlink(path.join(dir, name)).catch((error) => { if (error.code !== 'ENOENT') throw error })
    }
  }
} finally {
  await browser.close()
}
