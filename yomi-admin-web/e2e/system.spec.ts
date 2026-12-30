import { expect, test, type Page } from '@playwright/test'

import { confirmDialog, expectConfirmTitle, expectToast, login } from './helpers'

async function createParam(page: Page) {
  await page.goto('/#/system/param')
  await expect(page.getByRole('button', { name: '新增参数' })).toBeVisible()
  await page.getByRole('button', { name: '新增参数' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: '新增参数' })).toBeVisible()
  await dialog.getByLabel(/^参数名称/).fill('测试参数')
  await dialog.getByLabel(/^参数键/).fill('test.demo_key')
  await dialog.getByText('整数', { exact: true }).click()
  await dialog.getByLabel(/^参数值/).fill('abc')
  await dialog.getByRole('button', { name: '确定' }).click()
  await expect(dialog.getByText('请输入 64 位整数')).toBeVisible()
  await dialog.getByText('字符串', { exact: true }).click()
  await dialog.getByLabel(/^参数值/).fill('hello')
  await dialog.getByLabel(/^备注/).fill('e2e remark')
  await dialog.getByRole('button', { name: '确定' }).click()
  await expectToast(page, '新增成功，已对业务生效')
  const row = page.locator('tbody tr').filter({ hasText: 'test.demo_key' })
  await expect(row).toBeVisible()
  return row
}

test.describe('system pages', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('creates, edits, toggles and deletes a system parameter', async ({ page }) => {
    const row = await createParam(page)

    // 编辑
    await row.getByRole('button', { name: '编辑' }).click()
    const editDialog = page.getByRole('dialog')
    await expect(editDialog.getByRole('heading', { name: '编辑参数' })).toBeVisible()
    await editDialog.getByLabel(/^参数值/).fill('world')
    await editDialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '保存成功，已对业务生效')
    await expect(row).toContainText('world')

    // 启停
    const toggle = row.getByRole('switch')
    await expect(toggle).toHaveAttribute('aria-checked', 'true')
    await toggle.click()
    await expectConfirmTitle(page, '停用参数')
    await confirmDialog(page, '确定')
    await expectToast(page, '状态已更新')
    await expect(toggle).toHaveAttribute('aria-checked', 'false')

    // 删除
    await row.getByRole('button', { name: '删除' }).click()
    await expectConfirmTitle(page, '删除参数')
    await confirmDialog(page, '删除')
    await expectToast(page, '删除成功，业务读取方将回退默认值')
    await expect(page.locator('tbody tr').filter({ hasText: 'test.demo_key' })).toHaveCount(0)
  })

  test('manages roles including groups, status, cache refresh and delete', async ({ page }) => {
    await page.goto('/#/system/role')
    await expect(page.getByRole('button', { name: '新增角色' })).toBeVisible()

    await page.getByRole('button', { name: '新增角色' }).click()
    let dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expect(dialog.getByText('请输入角色编码')).toBeVisible()
    await expect(dialog.getByText('请输入角色名称')).toBeVisible()
    await dialog.getByLabel(/^角色编码/).fill('e2e_role')
    await dialog.getByLabel(/^角色名称/).fill('E2E 角色')
    await dialog.getByLabel(/^备注/).fill('created by e2e')
    await dialog.getByLabel(/^角色名称/).press('Enter')
    await expectToast(page, '新增成功')

    const row = page.locator('tbody tr').filter({ hasText: 'e2e_role' })
    await expect(row).toBeVisible()

    // 编辑
    await row.getByRole('button', { name: '编辑' }).click()
    dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^角色名称/).fill('E2E 角色已编辑')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '保存成功')
    await expect(row).toContainText('E2E 角色已编辑')

    // 分配权限组
    await row.getByRole('button', { name: '分配权限组' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('heading', { name: '分配权限组' })).toBeVisible()
    await expect(drawer.getByText('聚合权限')).toBeVisible()
    await drawer.getByText('系统管理', { exact: false }).first().click()
    await drawer.getByRole('button', { name: '保存' }).click()
    await expectToast(page, '权限组已保存')

    // 启停
    const toggle = row.getByRole('switch')
    await toggle.click()
    await expectConfirmTitle(page, '停用角色')
    await confirmDialog(page, '确定')
    await expectToast(page, '状态已更新')
    await expect(toggle).toHaveAttribute('aria-checked', 'false')

    // 刷新缓存
    await page.getByRole('button', { name: '刷新缓存' }).click()
    await expectConfirmTitle(page, '刷新权限缓存')
    await confirmDialog(page, '刷新')
    await expectToast(page, '刷新成功')

    // 删除
    await row.getByRole('button', { name: '删除' }).click()
    await expectConfirmTitle(page, '删除角色')
    await confirmDialog(page, '删除')
    await expectToast(page, '删除成功')
    await expect(page.locator('tbody tr').filter({ hasText: 'e2e_role' })).toHaveCount(0)
  })

  test('switches between substring and exact user and trace searches', async ({ page }) => {
    await page.goto('/#/system/user')
    const userSearch = page.getByPlaceholder('请输入用户名 / 昵称')
    await userSearch.fill('user00')
    await expect(page.locator('tbody')).toContainText('user002')
    const exactUser = page.getByRole('checkbox', { name: '精确匹配用户名' })
    await exactUser.click()
    await expect(exactUser).toBeChecked()
    await expect(page.locator('tbody')).not.toContainText('user002')
    await page.getByPlaceholder('请输入完整用户名').fill('user002')
    await expect(page.locator('tbody')).toContainText('user002')
    await page.getByRole('button', { name: '重置', exact: true }).click()
    await expect(userSearch).toHaveValue('')

    await page.goto('/#/system/http-record')
    const trace = '00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000001-01'
    const toggle = page.getByRole('checkbox', { name: '精确匹配 Traceparent' })
    await expect(page.locator('tbody')).toContainText('/api/system/user')
    await toggle.click()
    await expect(toggle).toBeChecked()
    const traceSearch = page.getByPlaceholder('请输入完整 Traceparent')
    await traceSearch.fill(trace.slice(0, -1))
    await expect(page.getByRole('button', { name: '详情' })).toHaveCount(0)
    await traceSearch.fill(trace)
    await expect(page.getByRole('button', { name: '详情' })).toHaveCount(1)
    await expect(page.locator('tbody')).toContainText('/api/system/user')
    await page.getByRole('button', { name: '重置', exact: true }).click()
    await expect(toggle).not.toBeChecked()
  })

  test('manages users with roles, reset password and delete', async ({ page }) => {
    await page.goto('/#/system/user')
    await expect(page.getByPlaceholder('请输入用户名 / 昵称')).toBeVisible()

    await page.getByRole('button', { name: '新增用户' }).click()
    let dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^用户名/).fill('ab')
    await dialog.getByLabel(/^密码/).fill('secret123')
    await dialog.getByLabel(/^昵称/).fill('E2E 用户')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expect(dialog.getByText('4-32 位字母、数字或下划线')).toBeVisible()
    await dialog.getByLabel(/^用户名/).fill('e2e_user')
    await dialog.getByLabel(/^邮箱/).fill('e2e@yomi.dev')
    await dialog.getByLabel(/^手机号/).fill('13800000000')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '新增成功')

    // 搜索新用户（输入防抖自动查询）
    await page.getByPlaceholder('请输入用户名 / 昵称').fill('e2e_user')
    const row = page.locator('tbody tr').filter({ hasText: 'e2e_user' })
    await expect(row).toBeVisible()

    // 编辑并停用
    await row.getByRole('button', { name: '编辑' }).click()
    dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^昵称/).fill('E2E 用户已编辑')
    await dialog.getByText('禁用', { exact: true }).click()
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectConfirmTitle(page, '停用用户')
    await confirmDialog(page, '确定')
    await expectToast(page, '保存成功')
    await expect(row).toContainText('E2E 用户已编辑')
    await expect(row.getByRole('switch')).toHaveAttribute('aria-checked', 'false')

    // 分配角色
    await row.getByRole('button', { name: '分配角色' }).click()
    dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: '分配角色' })).toBeVisible()
    await dialog.getByText('只读角色', { exact: false }).click()
    await dialog.getByRole('button', { name: '保存' }).click()
    await expectToast(page, '角色已保存')
    await expect(row).toContainText('只读角色')

    // 会话抽屉
    await row.getByRole('button', { name: '会话' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('heading', { name: /在线会话/ })).toBeVisible()
    await expect(drawer.getByText('该用户当前没有在线会话')).toBeVisible()
    await drawer.getByRole('button', { name: '关闭' }).click()

    // 重置密码
    await row.getByRole('button', { name: '重置密码' }).click()
    dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^新密码/).fill('resetpass123')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '密码已重置，该用户需使用新密码重新登录')

    // 删除
    await row.getByRole('button', { name: '删除' }).click()
    await expectConfirmTitle(page, '删除用户')
    await confirmDialog(page, '删除')
    await expectToast(page, '删除成功')
    await expect(page.locator('tbody tr').filter({ hasText: 'e2e_user' })).toHaveCount(0)
  })

  test('filters users by status and role', async ({ page }) => {
    await page.goto('/#/system/user')
    await expect(page.getByRole('combobox', { name: '账号状态' })).toBeVisible()

    await page.getByRole('combobox', { name: '账号状态' }).click()
    await page.getByRole('option', { name: '禁用' }).click()
    await expect(page.getByText(/共 4 条/)).toBeVisible()
    await expect(page.locator('tbody tr').first().getByRole('switch')).toHaveAttribute(
      'aria-checked',
      'false',
    )

    await page.getByRole('combobox', { name: '账号状态' }).click()
    await page.getByRole('option', { name: '全部状态' }).click()
    await expect(page.getByText(/共 28 条/)).toBeVisible()

    await page.getByRole('combobox', { name: '所属角色' }).click()
    await page.getByRole('option', { name: '只读角色' }).click()
    await expect(page.getByText(/共 1 条/)).toBeVisible()
    await expect(page.locator('tbody tr').first()).toContainText('user002')
  })

  test('toggles user status from the table', async ({ page }) => {
    await page.goto('/#/system/user')
    const row = page.locator('tbody tr').filter({ hasText: 'user007' })
    await expect(row.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
    await row.getByRole('switch').click()
    await expectConfirmTitle(page, '启用用户')
    await confirmDialog(page, '确定')
    await expectToast(page, '保存成功')
    await expect(row.getByRole('switch')).toHaveAttribute('aria-checked', 'true')
  })

  test('allows binding a disabled permission group', async ({ page }) => {
    await page.goto('/#/system/permission-group')
    const groupRow = page.locator('tbody tr').filter({ hasText: 'audit' })
    await groupRow.getByRole('switch').click()
    await expectConfirmTitle(page, '停用权限组')
    await confirmDialog(page, '确定')
    await expectToast(page, '状态已更新')

    await page.goto('/#/system/role')
    const roleRow = page.locator('tbody tr').filter({ hasText: 'viewer' })
    await roleRow.getByRole('button', { name: '分配权限组' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByText('聚合权限')).toBeVisible()
    await drawer.getByText('运营审计', { exact: true }).first().click()
    await drawer.getByRole('button', { name: '保存' }).click()
    await expectToast(page, '权限组已保存')
    await expect(page.getByRole('heading', { name: '分配权限组' })).toBeHidden()
  })

  test('views and revokes user sessions', async ({ page }) => {
    await page.goto('/#/system/user')
    const row = page.locator('tbody tr').filter({ hasText: 'admin' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: '会话' }).click()

    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('heading', { name: /在线会话 - 超级管理员/ })).toBeVisible()
    await expect(drawer.getByText('共 2 个会话')).toBeVisible()
    await expect(drawer.getByText('当前会话')).toBeVisible()

    const phoneSession = drawer.locator('tbody tr').filter({ hasText: '192.168.1.24' })
    await phoneSession.getByRole('button', { name: '下线' }).click()
    await expectConfirmTitle(page, '下线会话')
    await confirmDialog(page, '下线')
    await expectToast(page, '会话已下线')
    await expect(drawer.getByText('共 1 个会话')).toBeVisible()
    const revokeAll = drawer.getByRole('button', { name: '全部下线' })
    await expect(revokeAll).toBeDisabled()
    await revokeAll.locator('..').hover()
    await expect(page.getByText('全部下线会包含当前会话，请使用退出登录')).toBeVisible()
    await drawer.getByRole('button', { name: '关闭' }).click()
  })

  test('manages permissions and permission groups', async ({ page }) => {
    await page.goto('/#/system/permission')
    await expect(page.getByRole('button', { name: '新增权限' })).toBeVisible()

    await page.getByRole('button', { name: '新增权限' }).click()
    let dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^权限编码/).fill('e2e:menu')
    await dialog.getByLabel(/^权限名称/).fill('E2E 菜单')
    await dialog.getByLabel(/^菜单路径/).fill('/e2e')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '新增成功')

    const permRow = page.locator('tbody tr').filter({ hasText: 'e2e:menu' })
    await expect(permRow).toBeVisible()
    await permRow.getByRole('button', { name: '编辑' }).click()
    dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^权限名称/).fill('E2E 菜单已编辑')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '保存成功')
    await expect(permRow).toContainText('E2E 菜单已编辑')

    await permRow.getByRole('switch').click()
    await expectConfirmTitle(page, '停用权限')
    await confirmDialog(page, '确定')
    await expectToast(page, '状态已更新')

    await permRow.getByRole('button', { name: '删除' }).click()
    await expectConfirmTitle(page, '删除权限')
    await confirmDialog(page, '删除')
    await expectToast(page, '删除成功')

    // 接口类型权限
    await page.getByRole('button', { name: '新增权限' }).click()
    dialog = page.getByRole('dialog')
    await dialog.getByText('接口', { exact: true }).click()
    await dialog.getByLabel(/^权限编码/).fill('e2e:api')
    await dialog.getByLabel(/^权限名称/).fill('E2E 接口')
    await dialog.getByLabel(/^接口路径/).fill('/e2e/api')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '新增成功')
    const apiRow = page.locator('tbody tr').filter({ hasText: 'e2e:api' })
    await expect(apiRow).toBeVisible()
    await expect(apiRow).toContainText('GET')
    await expect(apiRow).toContainText('/e2e/api')
    await apiRow.getByRole('button', { name: '删除' }).click()
    await expectConfirmTitle(page, '删除权限')
    await confirmDialog(page, '删除')
    await expectToast(page, '删除成功')

    // 权限组
    await page.goto('/#/system/permission-group')
    await expect(page.getByRole('button', { name: '新增权限组' })).toBeVisible()
    await page.getByRole('button', { name: '新增权限组' }).click()
    dialog = page.getByRole('dialog')
    await dialog.getByLabel(/^权限组编码/).fill('e2e_group')
    await dialog.getByLabel(/^权限组名称/).fill('E2E 权限组')
    await dialog.getByRole('button', { name: '确定' }).click()
    await expectToast(page, '新增成功')

    const groupRow = page.locator('tbody tr').filter({ hasText: 'e2e_group' })
    await expect(groupRow).toBeVisible()

    await groupRow.getByRole('button', { name: '分配权限' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('heading', { name: '分配权限' })).toBeVisible()
    await drawer.getByPlaceholder('按名称 / 编码 / 路径搜索').fill('系统用户')
    await expect(drawer.getByText('系统用户', { exact: true }).first()).toBeVisible()
    await drawer.getByText('系统用户', { exact: true }).first().click()

    await drawer.getByRole('tab', { name: '接口权限' }).click()
    await drawer.getByPlaceholder('按名称 / 编码 / 路径搜索').fill('用户列表')
    await drawer.getByText('用户列表', { exact: true }).first().click()
    await drawer.getByRole('button', { name: '保存' }).click()
    await expectToast(page, '权限已保存')

    await groupRow.getByRole('button', { name: '删除' }).click()
    await expectConfirmTitle(page, '删除权限组')
    await confirmDialog(page, '删除')
    await expectToast(page, '删除成功')
  })

  test('opens detail dialogs from the five system pages', async ({ page }) => {
    await page.goto('/#/system/user')
    const userRow = page.locator('tbody tr').filter({ hasText: 'admin' }).first()
    await expect(userRow).toBeVisible()
    await userRow.getByRole('button', { name: '详情' }).click()
    let dialog = page.getByRole('dialog', { name: '用户详情' })
    await expect(dialog.getByRole('heading', { name: '用户详情' })).toBeVisible()
    await expect(dialog).toContainText('超级管理员')
    await expect(dialog).toContainText('user1@yomi.dev')
    await dialog.getByRole('button', { name: '关闭' }).click()

    await page.goto('/#/system/role')
    const roleRow = page.locator('tbody tr').filter({ hasText: 'viewer' }).first()
    await expect(roleRow).toBeVisible()
    await roleRow.getByRole('button', { name: '详情' }).click()
    dialog = page.getByRole('dialog', { name: '角色详情' })
    await expect(dialog.getByRole('heading', { name: '角色详情' })).toBeVisible()
    await expect(dialog).toContainText('只读角色')
    await expect(dialog).toContainText('系统管理')
    await expect(dialog).toContainText('系统用户')
    await dialog.getByRole('button', { name: '关闭' }).click()

    await page.goto('/#/system/permission-group')
    const groupRow = page.locator('tbody tr').filter({ hasText: 'system' }).first()
    await expect(groupRow).toBeVisible()
    await groupRow.getByRole('button', { name: '详情' }).click()
    dialog = page.getByRole('dialog', { name: '权限组详情' })
    await expect(dialog.getByRole('heading', { name: '权限组详情' })).toBeVisible()
    await expect(dialog).toContainText('系统管理')
    await expect(dialog).toContainText('用户列表')
    await dialog.getByRole('button', { name: '关闭' }).click()

    await page.goto('/#/system/permission')
    const permissionRow = page.locator('tbody tr').filter({ hasText: 'system:user:list' }).first()
    await expect(permissionRow).toBeVisible()
    await permissionRow.getByRole('button', { name: '详情' }).click()
    dialog = page.getByRole('dialog', { name: '权限详情' })
    await expect(dialog.getByRole('heading', { name: '权限详情' })).toBeVisible()
    await expect(dialog).toContainText('用户列表')
    await expect(dialog).toContainText('GET')
    await expect(dialog).toContainText('/api/system/user')
    await dialog.getByRole('button', { name: '关闭' }).click()

    await page.goto('/#/system/param')
    const paramRow = page.locator('tbody tr').filter({ hasText: 'order.auto_cancel_days' }).first()
    await expect(paramRow).toBeVisible()
    await paramRow.getByRole('button', { name: '详情' }).click()
    dialog = page.getByRole('dialog', { name: '参数详情' })
    await expect(dialog.getByRole('heading', { name: '参数详情' })).toBeVisible()
    await expect(dialog).toContainText('订单自动取消天数')
    await expect(dialog.getByText('7', { exact: true })).toBeVisible()
    await dialog.getByRole('button', { name: '关闭' }).click()
  })

  test('filters audit logs and inspects http record details', async ({ page }) => {
    await page.goto('/#/system/audit-log')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await page.getByPlaceholder('审计事件 ID').fill('9001')
    await expect(page.getByRole('button', { name: '时间范围' })).toBeDisabled()
    await expect(page.locator('tbody tr')).toHaveCount(2)
    await expect(page.locator('tbody')).toContainText('9001')
    await page.getByRole('button', { name: '重置' }).click()
    await expect(page.locator('tbody tr').first()).toBeVisible()

    // 时间范围：连续选择起止日期、修改时间并应用
    await page.getByRole('button', { name: '时间范围' }).click()
    const now = new Date()
    const pad2 = (value: number) => String(value).padStart(2, '0')
    const monthPrefix = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`
    const dayButtons = page.locator('.rdp-month td:not(.rdp-outside) button.rdp-day_button')
    await dayButtons.filter({ hasText: /^10$/ }).click()
    await dayButtons.filter({ hasText: /^12$/ }).click()
    await page.getByLabel('开始时间').fill('9:30')
    await page.getByRole('button', { name: '应用' }).click()
    const rangeTrigger = page.getByRole('button', { name: '时间范围' })
    await expect(rangeTrigger).toContainText(`${monthPrefix}-10 09:30`)
    await expect(rangeTrigger).toContainText(`${monthPrefix}-12 23:59`)

    // 清除：恢复默认的今天范围并关闭弹层
    await rangeTrigger.click()
    await page.getByRole('button', { name: '清除' }).click()
    await expect(page.locator('.rdp-root')).toHaveCount(0)
    await expect(rangeTrigger).toContainText(
      `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} 00:00`,
    )

    // 快捷选择：单击即生效并关闭弹层
    await rangeTrigger.click()
    await page.getByRole('button', { name: '近 7 天' }).click()
    await expect(page.locator('.rdp-root')).toHaveCount(0)
    const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
    await expect(rangeTrigger).toContainText(
      `${sevenDaysAgo.getFullYear()}-${pad2(sevenDaysAgo.getMonth() + 1)}-${pad2(sevenDaysAgo.getDate())} 00:00`,
    )
    await page.getByRole('button', { name: '重置' }).click()
    await expect(page.locator('tbody tr').first()).toBeVisible()

    await page.goto('/#/system/http-record')
    await expect(page.locator('tbody tr').first()).toBeVisible()

    // 方法筛选
    await page.getByRole('combobox', { name: '方法' }).click()
    await page.getByRole('option', { name: 'POST', exact: true }).click()
    await expect(page.locator('tbody tr').first()).toBeVisible()
    await expect(page.locator('tbody')).not.toContainText('GET')
    await page.getByRole('button', { name: '重置' }).click()
    await expect(page.locator('tbody')).toContainText('GET')

    await page.locator('tbody tr').first().getByRole('button', { name: '详情' }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByRole('heading', { name: '访问记录详情' })).toBeVisible()
    await expect(drawer.getByText('请求头')).toBeVisible()
    await expect(drawer.locator('pre').first()).toContainText('Authorization')
    await drawer.getByRole('button', { name: '关闭' }).click()
  })
})
