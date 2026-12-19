import { http, delay } from 'msw'

import { nextId, now, permissionGroups, permissions } from '../db'

import { ok, fail, readBody, text, currentUser, unauthorized, pageOf } from './shared'

export const permissionHandlers = [
  http.get('*/api/system/permission', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const type = query.get('type') ?? ''
    const status = query.get('status') ?? ''
    const filtered = permissions.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.code.toLowerCase().includes(keyword) ||
        item.name.toLowerCase().includes(keyword)
      return matchKeyword && (!type || item.type === type) && (!status || item.status === status)
    })
    return ok(pageOf(filtered, query))
  }),

  http.post('*/api/system/permission/create', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const code = text(body.code).trim()
    if (permissions.some((item) => item.code === code)) {
      return fail('ADMIN_PERMISSION_CODE_EXISTS', '权限编码已存在')
    }
    const type = body.type === 'API' ? 'API' : 'MENU'
    const uiPath = text(body.uiPath).trim()
    const httpMethod = text(body.httpMethod).trim()
    const httpPath = text(body.httpPath).trim()
    if (
      type === 'MENU' &&
      permissions.some((item) => item.type === 'MENU' && item.uiPath === uiPath && uiPath !== '')
    ) {
      return fail('ADMIN_PERMISSION_RESOURCE_EXISTS', '权限资源已存在')
    }
    if (
      type === 'API' &&
      permissions.some(
        (item) =>
          item.type === 'API' &&
          item.httpMethod === httpMethod &&
          item.httpPath === httpPath &&
          httpPath !== '',
      )
    ) {
      return fail('ADMIN_PERMISSION_RESOURCE_EXISTS', '权限资源已存在')
    }
    const permission = {
      id: nextId('permission'),
      code,
      name: text(body.name).trim() || code,
      type: type as 'MENU' | 'API',
      uiPath: type === 'MENU' ? uiPath : '',
      httpMethod: type === 'API' ? httpMethod : '',
      httpPath: type === 'API' ? httpPath : '',
      status: 'ENABLED' as const,
      remark: text(body.remark).trim(),
      createTime: now(),
      updateTime: now(),
    }
    permissions.unshift(permission)
    return ok(permission)
  }),

  http.post('*/api/system/permission/update', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const permission = permissions.find((item) => item.id === text(body.id))
    if (!permission) return fail('ADMIN_PERMISSION_NOT_FOUND', '权限不存在')
    if (body.name !== undefined) permission.name = text(body.name).trim()
    if (body.uiPath !== undefined) permission.uiPath = text(body.uiPath).trim()
    if (body.httpMethod !== undefined) permission.httpMethod = text(body.httpMethod).trim()
    if (body.httpPath !== undefined) permission.httpPath = text(body.httpPath).trim()
    if (body.remark !== undefined) permission.remark = text(body.remark).trim()
    permission.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/permission/delete', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    const index = permissions.findIndex((item) => item.id === id)
    if (index === -1) return ok()
    permissions.splice(index, 1)
    for (const group of permissionGroups) {
      group.permissionIds = group.permissionIds.filter((permissionId) => permissionId !== id)
    }
    return ok()
  }),

  http.post('*/api/system/permission/set-status', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const permission = permissions.find((item) => item.id === text(body.id))
    if (!permission) return fail('ADMIN_PERMISSION_NOT_FOUND', '权限不存在')
    if (body.status === 'ENABLED' || body.status === 'DISABLED') permission.status = body.status
    permission.updateTime = now()
    return ok()
  }),
]
