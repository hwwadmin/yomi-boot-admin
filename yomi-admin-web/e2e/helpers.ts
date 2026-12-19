import { expect, type Page } from '@playwright/test'

export async function readCaptchaCode(page: Page): Promise<string> {
  const image = page.locator('img[alt="验证码"], img[alt="Captcha"]')
  await expect(image).toBeVisible()
  const src = (await image.getAttribute('src')) ?? ''
  const decoded = decodeURIComponent(src)
  const match = decoded.match(/>(\d{4})</)
  return match?.[1] ?? ''
}

export async function submitLoginForm(page: Page, username: string, password: string) {
  const code = await readCaptchaCode(page)
  await page.locator('#login-username').fill(username)
  await page.locator('#login-password').fill(password)
  await page.locator('#login-captcha').fill(code)
  await page.locator('button[type=submit]').click()
}

export interface LoginOptions {
  username?: string
  password?: string
  target?: string
}

export async function login(page: Page, options: LoginOptions = {}) {
  const { username = 'admin', password = 'admin123', target } = options
  const loginPath = target ? `/#/login?redirect=${encodeURIComponent(target)}` : '/#/login'
  await page.goto(loginPath)
  await expect(page.locator('form')).toBeVisible()
  await submitLoginForm(page, username, password)

  const expected = target ? new RegExp(`#${target.replace(/[/]/g, '\\/')}`) : /#\/dashboard/
  await expect(page).toHaveURL(expected)
}

export async function openUserMenu(page: Page) {
  await page
    .locator('header')
    .getByRole('button', { name: /用户菜单|User menu/ })
    .click()
}

export async function expectToast(page: Page, text: string | RegExp) {
  await expect(page.locator('.ui-toast-root').filter({ hasText: text }).first()).toBeVisible()
}

export async function expectConfirmTitle(page: Page, title: string | RegExp) {
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: title })).toBeVisible()
}

export async function confirmDialog(page: Page, buttonName: string | RegExp) {
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: buttonName }).click()
}
