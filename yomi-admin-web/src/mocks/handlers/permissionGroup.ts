import { http, delay } from 'msw'

import {
  groupView,
  nextId,
  now,
  permissionGroups,
  permissions,
  roles,
  type MockPermissionGroup,
} from '../db'

import { ok, fail, readBody, text, textList, currentUser, unauthorized, pageOf } from './shared'

export const permissionGroupHandlers = [
  http.get('*/api/system/permission-group', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const status = query.get('status') ?? ''
    const filtered = permissionGroups.filter((group) => {
      const matchKeyword =
        !keyword ||
        group.code.toLowerCase().includes(keyword) ||
        group.name.toLowerCase().includes(keyword)
      return matchKeyword && (!status || group.status === status)
    })
    return ok(pageOf(filtered.map(groupView), query))
  }),

  http.get('*/api/system/permission-group/detail', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const group = permissionGroups.find((item) => item.id === query.get('id'))
    if (!group) return fail('ADMIN_PERMISSION_GROUP_NOT_FOUND', '权限组不存在')
    return ok({
      ...groupView(group),
      permissionIds: group.permissionIds,
    })
  }),

  http.post('*/api/system/permission-group/create', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const code = text(body.code).trim()
    if (permissionGroups.some((group) => group.code === code)) {
      return fail('ADMIN_PERMISSION_GROUP_CODE_EXISTS', '权限组编码已存在')
    }
    const group: MockPermissionGroup = {
      id: nextId('group'),
      code,
      name: text(body.name).trim() || code,
      status: 'ENABLED',
      remark: text(body.remark).trim(),
      permissionIds: [],
      createTime: now(),
      updateTime: now(),
    }
    permissionGroups.unshift(group)
    return ok(groupView(group))
  }),

  http.post('*/api/system/permission-group/update', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const group = permissionGroups.find((item) => item.id === text(body.id))
    if (!group) return fail('ADMIN_PERMISSION_GROUP_NOT_FOUND', '权限组不存在')
    if (body.name !== undefined) group.name = text(body.name).trim()
    if (body.remark !== undefined) group.remark = text(body.remark).trim()
    group.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/permission-group/delete', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    const index = permissionGroups.findIndex((group) => group.id === id)
    if (index === -1) return ok()
    if (roles.some((role) => role.groupIds.includes(id))) {
      return fail('ADMIN_PERMISSION_GROUP_BOUND_TO_ROLES', '权限组已绑定角色，无法删除')
    }
    permissionGroups.splice(index, 1)
    return ok()
  }),

  http.post('*/api/system/permission-group/set-status', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const group = permissionGroups.find((item) => item.id === text(body.id))
    if (!group) return fail('ADMIN_PERMISSION_GROUP_NOT_FOUND', '权限组不存在')
    if (body.status === 'ENABLED' || body.status === 'DISABLED') group.status = body.status
    group.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/permission-group/bind-permission', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const group = permissionGroups.find((item) => item.id === text(body.groupId))
    if (!group) return fail('ADMIN_PERMISSION_GROUP_NOT_FOUND', '权限组不存在')
    const permissionIds = [...new Set(textList(body.permissionIds))]
    for (const permissionId of permissionIds) {
      const permission = permissions.find((item) => item.id === permissionId)
      if (!permission) return fail('ADMIN_PERMISSION_NOT_FOUND', '权限不存在')
    }
    group.permissionIds = permissionIds
    group.updateTime = now()
    return ok()
  }),
]
