import { expect, test } from '@playwright/test'

test.describe('design system page', () => {
  test('selects only yesterday across a month boundary', async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 2, 1, 12))
    await page.goto('/#/design')
    const trigger = page.getByRole('button', { name: '时间范围' })
    await trigger.click()
    await page.getByRole('button', { name: '昨天', exact: true }).click()
    await expect(trigger).toHaveText('2026-02-28 00:00 – 2026-02-28 23:59')
  })

  test('renders specimen sections and interactive overlays', async ({ page }) => {
    await page.goto('/#/design')
    await expect(page.getByRole('heading', { name: 'Yomi Admin Design System' })).toBeVisible()
    await expect(page.getByText('Form controls')).toBeVisible()
    await expect(page.getByText('Table and empty state')).toBeVisible()

    await page.getByRole('button', { name: 'Open dialog' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Edit parameter')).toBeVisible()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(dialog).toBeHidden()

    await page.getByRole('button', { name: 'Open alert dialog' }).click()
    const alert = page.getByRole('alertdialog')
    await expect(alert.getByText('Delete permission')).toBeVisible()
    await alert.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('Confirmed')).toBeVisible()

    await page.getByRole('button', { name: 'Success toast' }).click()
    await expect(page.getByText('Saved successfully')).toBeVisible()
  })
})
