import { expect, test } from '@playwright/test'

test.describe('design system page', () => {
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

    await page.getByRole('button', { name: 'Open drawer' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByText('Assign permissions')).toBeVisible()
    await drawer.getByRole('button', { name: 'Cancel' }).click()
    await expect(drawer).toBeHidden()

    await page.getByRole('button', { name: 'Open alert dialog' }).click()
    const alert = page.getByRole('alertdialog')
    await expect(alert.getByText('Delete permission')).toBeVisible()
    await alert.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('Confirmed')).toBeVisible()

    await page.getByRole('button', { name: 'Success toast' }).click()
    await expect(page.getByText('Saved successfully')).toBeVisible()
  })
})
