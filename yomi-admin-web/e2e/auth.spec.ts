import { expect, test } from '@playwright/test'

import {
  confirmDialog,
  expectToast,
  login,
  openUserMenu,
  readCaptchaCode,
  submitLoginForm,
} from './helpers'

test.describe('authentication flow', () => {
  test('logs in, restores session after reload, updates profile, toggles theme and logs out', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/#\/login/)
    await expect(page.getByRole('heading', { name: '登录' })).toBeVisible()
    await expect(page.getByText('mock 模式，演示账号：admin / admin123')).toBeVisible()

    await login(page)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('超级管理员')

    // 刷新后通过本地 token 恢复登录态
    await page.reload()
    await expect(page).toHaveURL(/#\/dashboard/)
    await expect(page.locator('header')).toContainText('超级管理员')

    // 个人资料
    await openUserMenu(page)
    await page.getByRole('menuitem', { name: '个人资料' }).click()
    const profileDialog = page.getByRole('dialog')
    await expect(profileDialog.getByRole('heading', { name: '个人资料' })).toBeVisible()
    await profileDialog.getByLabel(/^昵称/).fill('测试管理员')
    await profileDialog.getByLabel(/^邮箱/).fill('tester@yomi.dev')
    await profileDialog.getByRole('button', { name: '保存' }).click()
    await expectToast(page, '个人资料已更新')
    await expect(page.locator('header')).toContainText('测试管理员')

    // 主题切换
    const html = page.locator('html')
    await expect(html).not.toHaveClass(/dark/)
    await page.getByRole('button', { name: '切换为暗色' }).click()
    await expect(html).toHaveClass(/dark/)
    await page.getByRole('button', { name: '切换为亮色' }).click()
    await expect(html).not.toHaveClass(/dark/)

    // 语言切换
    await page.getByRole('button', { name: '切换语言' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
    await expect(page.getByRole('button', { name: 'Switch language' })).toBeVisible()
    await page.getByRole('button', { name: 'Switch language' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')

    // 退出登录
    await openUserMenu(page)
    await page.getByRole('menuitem', { name: '退出登录' }).click()
    await confirmDialog(page, '退出')
    await expect(page).toHaveURL(/#\/login/)
    await expectToast(page, '已退出登录')
  })

  test('shows business error on invalid credentials and refreshes captcha', async ({ page }) => {
    await page.goto('/#/login')
    await submitLoginForm(page, 'admin', 'wrong-password')

    await expectToast(page, '用户名或密码错误')
    await expect(page.locator('#login-captcha')).toHaveValue('')
    await expect(page).toHaveURL(/#\/login/)
  })

  test('redirects back to the requested page after login', async ({ page }) => {
    await page.goto('/#/system/param')
    await expect(page).toHaveURL(/#\/login\?redirect=%2Fsystem%2Fparam/)
    await submitLoginForm(page, 'admin', 'admin123')

    await expect(page).toHaveURL(/#\/system\/param/)
    await expect(page.getByRole('button', { name: '新增参数' })).toBeVisible()
  })

  test('changes password and requires login with the new password', async ({ page }) => {
    await login(page)
    await openUserMenu(page)
    await page.getByRole('menuitem', { name: '修改密码' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: '修改密码' })).toBeVisible()
    await dialog.getByLabel(/^原密码/).fill('admin123')
    await dialog.getByLabel(/^新密码/).fill('newpass123')
    await dialog.getByLabel(/^确认新密码/).fill('newpass123')
    await dialog.getByRole('button', { name: '确定' }).click()

    await expect(page).toHaveURL(/#\/login/)
    await expectToast(page, '密码已修改，请使用新密码重新登录')
    await expect(page.locator('#login-password')).toHaveValue('')
    const code = await readCaptchaCode(page)
    await page.locator('#login-username').fill('admin')
    await page.locator('#login-password').fill('newpass123')
    await page.locator('#login-captcha').fill(code)
    await page.locator('button[type=submit]').click()
    await expect(page).toHaveURL(/#\/dashboard/)
  })

  test('expires session when stored token is invalid', async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('yomi:token')) {
        localStorage.setItem('yomi:token', 'mock.ghost.invalid')
      }
    })
    await page.goto('/#/system/param')
    await expect(page).toHaveURL(/#\/login\?redirect=%2Fsystem%2Fparam/)
    await expectToast(page, '登录已过期，请重新登录')
    await expect(page.evaluate(() => localStorage.getItem('yomi:token'))).resolves.toBeNull()
  })

  test('unknown routes render 404 with matching title', async ({ page }) => {
    await page.goto('/#/missing-page')
    await expect(page.getByText('抱歉，您访问的页面不存在')).toBeVisible()
    await expect(page).toHaveTitle('404 · Yomi Admin')
  })

  test('collapsed sidebar icon navigation works', async ({ page }) => {
    await login(page)
    await page.getByRole('button', { name: '收起侧边栏' }).click()
    await expect(page.getByRole('button', { name: '展开侧边栏' })).toBeVisible()
    const nav = page.getByRole('navigation', { name: '导航菜单' })
    await nav.getByRole('link', { name: '系统参数' }).click()
    await expect(page).toHaveURL(/#\/system\/param/)
    await expect(page.getByRole('button', { name: '新增参数' })).toBeVisible()
  })

  test('renders collapsible sidebar directory groups', async ({ page }) => {
    await login(page)
    const nav = page.getByRole('navigation', { name: '导航菜单' })
    await expect(nav.getByText('MAIN / 主页')).toHaveCount(0)
    await expect(nav.getByRole('link', { name: '首页' })).toBeVisible()
    const systemGroup = nav.getByRole('button', { name: '系统管理' })
    const auditGroup = nav.getByRole('button', { name: '运营审计' })
    await expect(systemGroup).toHaveAttribute('aria-expanded', 'false')
    await expect(auditGroup).toHaveAttribute('aria-expanded', 'false')
    await expect(nav.getByRole('link', { name: '系统用户' })).toHaveCount(0)

    await systemGroup.click()
    await expect(systemGroup).toHaveAttribute('aria-expanded', 'true')
    await expect(nav.getByRole('link', { name: '系统用户' })).toBeVisible()
    await expect(nav.getByRole('link', { name: '角色' })).toBeVisible()
    await expect(nav.getByRole('link', { name: '权限组' })).toBeVisible()
    await expect(nav.getByRole('link', { name: '系统参数' })).toBeVisible()

    await auditGroup.click()
    await expect(auditGroup).toHaveAttribute('aria-expanded', 'true')
    await expect(nav.getByRole('link', { name: '访问记录' })).toBeVisible()
    await expect(nav.getByRole('link', { name: '审计日志' })).toBeVisible()

    await systemGroup.click()
    await expect(systemGroup).toHaveAttribute('aria-expanded', 'false')
    await expect(nav.getByRole('link', { name: '系统用户' })).toHaveCount(0)

    await page.goto('/#/system/role')
    await expect(nav.getByRole('button', { name: '系统管理' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await expect(nav.getByRole('link', { name: '角色' })).toBeVisible()
  })

  test('restricts menus and routes by backend permissions', async ({ page }) => {
    await login(page, { username: 'user003', password: 'test1234' })
    const nav = page.getByRole('navigation', { name: '导航菜单' })
    await expect(nav.getByRole('button', { name: '系统管理' })).toHaveCount(0)
    await nav.getByRole('button', { name: '运营审计' }).click()
    await expect(nav.getByRole('link', { name: '访问记录' })).toBeVisible()
    await expect(nav.getByRole('link', { name: '审计日志' })).toBeVisible()

    await page.goto('/#/system/user')
    await expect(page).toHaveURL(/#\/403/)
    await expect(page.getByText('抱歉，您没有访问该页面的权限')).toBeVisible()
  })

  test('keeps login controls usable on narrow screens', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/#/login')
    await expect(page.getByAltText('验证码')).toBeVisible()
    const password = page.locator('#login-password')
    await page.getByRole('button', { name: '显示密码' }).click()
    await expect(password).toHaveAttribute('type', 'text')
    await page.getByRole('button', { name: '隐藏密码' }).click()
    await expect(password).toHaveAttribute('type', 'password')

    const captcha = page.locator('#login-captcha')
    const refresh = page.getByRole('button', { name: '点击刷新验证码' })
    const field = await captcha.boundingBox()
    const image = await refresh.boundingBox()
    if (!field || !image) throw new Error('Captcha controls must be visible')
    expect(field.x + field.width).toBeLessThanOrEqual(image.x)
    expect(image.x + image.width).toBeLessThanOrEqual(320)
    await page.locator('button[type=submit]').click()
    await expect(page.getByRole('alert')).toHaveCount(3)
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
  })

  test('mobile sidebar navigation works', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await login(page)
    await page.getByRole('button', { name: '打开导航' }).click()
    const nav = page.getByRole('navigation', { name: '导航菜单' })
    await expect(nav).toBeVisible()
    await nav.getByRole('button', { name: '系统管理' }).click()
    await nav.getByRole('link', { name: '系统参数' }).click()
    await expect(page).toHaveURL(/#\/system\/param/)
    await expect(page.getByRole('button', { name: '新增参数' })).toBeVisible()
  })

  test('opens command palette with keyboard shortcut and navigates', async ({ page }) => {
    await login(page)
    await page.keyboard.press('Control+k')
    const input = page.getByPlaceholder('输入页面或操作名称')
    await expect(input).toBeVisible()
    await input.fill('参数')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#\/system\/param/)
    await expect(page.getByRole('button', { name: '新增参数' })).toBeVisible()
  })
})
