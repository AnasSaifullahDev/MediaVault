import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

process.env.PLAYWRIGHT_BROWSERS_PATH = fileURLToPath(new URL('../.browser-cache', import.meta.url))
const { chromium } = await import('@playwright/test')
import html from '../mobile/web-content.js'

const css = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] || ''
assert.match(css, /@media\s*\(max-width:\s*720px\)/)
assert.match(css, /@media\s*\(min-width:\s*721px\)/)
assert.doesNotMatch(css, /@media\s*\(width\s*[<>]=/)

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('https://mediavault.local/**', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await page.goto('https://mediavault.local/')
  await page.getByText('Continue Watching or Reading').waitFor()
  const background = await page.locator('.mv-app').evaluate((element) => getComputedStyle(element).backgroundColor)
  assert.equal(background, 'rgb(11, 10, 18)')
  const buttonColor = await page.locator('.mv-topbar .mv-button').evaluate((element) => getComputedStyle(element).backgroundColor)
  assert.equal(buttonColor, 'rgb(129, 82, 232)')
  assert.equal(await page.locator('.mv-bottom-nav').isVisible(), true)
  assert.equal(await page.locator('.mv-sidebar').isVisible(), false)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByLabel('Title *').fill('Mobile verification')
  await page.getByRole('button', { name: 'Create entry', exact: true }).click()
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByText('Mobile verification').first().waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByText('Mobile verification').first().waitFor()
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByRole('button', { name: 'Light mode' }).click()
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light')
  assert.deepEqual(errors, [])
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await desktop.route('https://mediavault.local/**', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await desktop.goto('https://mediavault.local/')
  const sidebar = desktop.locator('.mv-sidebar')
  const originalWidth = (await sidebar.boundingBox()).width
  await desktop.getByRole('button', { name: 'Collapse sidebar' }).click()
  await desktop.waitForFunction(() => document.querySelector('.mv-sidebar').getBoundingClientRect().width < 100)
  assert.ok(originalWidth > 200)
  await desktop.getByRole('button', { name: 'Expand sidebar' }).click()
  await desktop.waitForFunction(() => document.querySelector('.mv-sidebar').getBoundingClientRect().width > 200)
  await desktop.close()
  const backup = await page.evaluate(() => localStorage.getItem('mediaEntries'))
  const native = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await native.addInitScript(() => {
    window.nativeMessages = []
    window.ReactNativeWebView = { postMessage: (message) => window.nativeMessages.push(JSON.parse(message)) }
  })
  await native.route('https://mediavault.local/**', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await native.goto('https://mediavault.local/')
  await native.getByRole('button', { name: 'More', exact: true }).click()
  await native.getByRole('button', { name: 'Import backup' }).click()
  assert.equal(await native.evaluate(() => window.nativeMessages[0]?.type), 'import')
  await native.evaluate((text) => window.dispatchEvent(new CustomEvent('mediavault-native-import', { detail: text })), backup)
  await native.getByRole('dialog', { name: 'Import backup' }).getByRole('button', { name: 'Import', exact: true }).click()
  await native.getByRole('button', { name: 'Library', exact: true }).click()
  await native.getByText('Mobile verification').first().waitFor()
  await native.evaluate(() => window.dispatchEvent(new CustomEvent('mediavault-native-import', { detail: '{invalid' })))
  await native.getByRole('dialog', { name: 'Import backup' }).getByText('It is not a valid backup file.', { exact: false }).waitFor()
  await native.getByRole('button', { name: 'Close', exact: true }).click()
  await native.getByRole('button', { name: 'More', exact: true }).click()
  await native.getByRole('button', { name: 'Export backup' }).click()
  await native.waitForFunction(() => window.nativeMessages.some((message) => message.type === 'export'))
  const exported = await native.evaluate(() => window.nativeMessages.find((message) => message.type === 'export').text)
  assert.ok(JSON.parse(exported).entries.some((entry) => entry.title === 'Mobile verification'))
  await native.close()
  console.log('Mobile UI, original palette, entry creation, persistence and theme verified.')
} finally {
  await browser.close()
}
