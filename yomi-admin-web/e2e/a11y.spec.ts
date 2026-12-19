import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

import { login } from './helpers'

async function expectNoAxeViolations(page: Page) {
  await expect(page.locator('.ui-toast-root')).toHaveCount(0, { timeout: 6000 })
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(' ')).slice(0, 5),
    })),
  ).toEqual([])
}

test.describe('accessibility', () => {
  test('login page passes axe checks', async ({ page }) => {
    await page.goto('/#/login')
    await expect(page.locator('form')).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('dashboard and main pages pass axe checks', async ({ page }) => {
    await login(page)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectNoAxeViolations(page)

    await page.goto('/#/system/param')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await expectNoAxeViolations(page)

    await page.goto('/#/system/user')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await expectNoAxeViolations(page)

    await page.goto('/#/system/audit-log')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await page.getByRole('button', { name: '时间范围' }).click()
    await expect(page.getByRole('button', { name: '应用' })).toBeVisible()
    await page.waitForTimeout(250)
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
  })

  test('design specimen page passes axe checks', async ({ page }) => {
    await page.goto('/#/design')
    await expect(page.getByRole('heading', { name: 'Yomi Admin Design System' })).toBeVisible()
    await expectNoAxeViolations(page)
  })
})

test.describe('dark theme accessibility', () => {
  test.use({ colorScheme: 'dark' })

  test('login, dashboard and design pages pass axe checks in dark mode', async ({ page }) => {
    await page.goto('/#/login')
    await expect(page.locator('form')).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await expectNoAxeViolations(page)

    await login(page)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectNoAxeViolations(page)

    await page.goto('/#/design')
    await expect(page.getByRole('heading', { name: 'Yomi Admin Design System' })).toBeVisible()
    await expectNoAxeViolations(page)
  })
})
