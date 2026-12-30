import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

process.env.PLAYWRIGHT_BROWSERS_PATH = fileURLToPath(new URL('../.browser-cache', import.meta.url))
const { chromium } = await import('@playwright/test')
import html from '../mobile/web-content.js'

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
  console.log('Mobile UI, original palette, entry creation, persistence and theme verified.')
} finally {
  await browser.close()
}
