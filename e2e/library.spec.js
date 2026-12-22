import { test, expect } from '@playwright/test'

test('create, find, and persist an entry', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '+ Create entry' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('Enter title').fill('A Test Series')
  await dialog.getByRole('button', { name: 'Create entry', exact: true }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'All Entries', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search library' }).fill('A Test Series')
  await expect(page.getByRole('button', { name: 'Open A Test Series' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'All Entries', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search library' }).fill('A Test Series')
  await expect(page.getByRole('button', { name: 'Open A Test Series' })).toBeVisible()
})

test('dashboard navigation and views work', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Continue Watching or Reading' })).toBeVisible()
  await page.getByRole('button', { name: 'Statistics', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Statistics', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Table view' }).click()
  await expect(page.getByRole('table')).toBeVisible()
})

test('quick progress survives reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Add one to Example Anime' }).first().click()
  await page.reload()
  await page.getByRole('button', { name: 'Open Example Anime' }).first().click()
  await expect(page.getByRole('dialog')).toContainText('6')
})

test('mobile layout supports navigation and keyboard form controls', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await page.getByRole('button', { name: '+ Create entry' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Back' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'All Entries', exact: true }).click()
  await expect(page.getByRole('searchbox', { name: 'Search library' })).toBeVisible()
})
