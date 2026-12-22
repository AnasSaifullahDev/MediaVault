import { chromium } from '@playwright/test'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  await page.goto(process.env.MEDIA_VAULT_URL || 'http://127.0.0.1:5173')
  await page.getByRole('heading', { name: 'Continue Watching or Reading' }).waitFor()
  await page.screenshot({ path: 'docs/dashboard.png' })
} finally {
  await browser.close()
}
