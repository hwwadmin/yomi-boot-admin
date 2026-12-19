import { expect, test } from '@playwright/test'

test.describe('design system visual baseline', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('design page light theme', async ({ page }) => {
    await page.goto('/#/design')
    await expect(page.getByRole('heading', { name: 'Yomi Admin Design System' })).toBeVisible()
    await expect(page.getByText('Table and empty state')).toBeVisible()
    await page.evaluate('document.fonts.ready')
    await expect(page).toHaveScreenshot('design-light.png', {
      fullPage: true,
      animations: 'disabled',
      mask: [page.locator('button[aria-label="时间范围"], button[aria-label="Date range"]')],
    })
  })
})

test.describe('design system visual baseline dark', () => {
  test.use({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' })

  test('design page dark theme', async ({ page }) => {
    await page.goto('/#/design')
    await expect(page.getByRole('heading', { name: 'Yomi Admin Design System' })).toBeVisible()
    await expect(page.getByText('Table and empty state')).toBeVisible()
    await page.evaluate('document.fonts.ready')
    await expect(page).toHaveScreenshot('design-dark.png', {
      fullPage: true,
      animations: 'disabled',
      mask: [page.locator('button[aria-label="时间范围"], button[aria-label="Date range"]')],
    })
  })
})
