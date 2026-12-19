import { http, delay } from 'msw'

import {
  findRoleById,
  nextId,
  now,
  permissionGroups,
  permissions,
  roleDetail,
  roleView,
  roles,
  users,
  type MockRole,
} from '../db'

import { ok, fail, readBody, text, textList, currentUser, unauthorized, pageOf } from './shared'

export const roleHandlers = [
  http.get('*/api/system/role', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const status = query.get('status') ?? ''
    const filtered = roles.filter((role) => {
      const matchKeyword =
        !keyword ||
        role.code.toLowerCase().includes(keyword) ||
        role.name.toLowerCase().includes(keyword)
      return matchKeyword && (!status || role.status === status)
    })
    return ok(pageOf(filtered.map(roleView), query))
  }),

  http.get('*/api/system/role/detail', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const role = findRoleById(query.get('id') ?? '')
    if (!role) return fail('ADMIN_ROLE_NOT_FOUND', '角色不存在')
    return ok(roleDetail(role))
  }),

  http.post('*/api/system/role/create', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const code = text(body.code).trim()
    if (roles.some((role) => role.code === code)) {
      return fail('ADMIN_ROLE_CODE_EXISTS', '角色编码已存在')
    }
    const role: MockRole = {
      id: nextId('role'),
      code,
      name: text(body.name).trim() || code,
      builtin: false,
      status: 'ENABLED',
      remark: text(body.remark).trim(),
      groupIds: [],
      createTime: now(),
      updateTime: now(),
    }
    roles.unshift(role)
    return ok(roleView(role))
  }),

  http.post('*/api/system/role/update', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const role = findRoleById(text(body.id))
    if (!role) return fail('ADMIN_ROLE_NOT_FOUND', '角色不存在')
    if (body.name !== undefined) role.name = text(body.name).trim()
    if (body.remark !== undefined) role.remark = text(body.remark).trim()
    role.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/role/delete', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    const index = roles.findIndex((role) => role.id === id)
    if (index === -1) return ok()
    const role = roles[index]!
    if (role.builtin) return fail('ADMIN_BUILTIN_ROLE_IMMUTABLE', '内置角色不允许变更或删除')
    if (users.some((item) => item.roleIds.includes(id))) {
      return fail('ADMIN_ROLE_BOUND_TO_USERS', '角色已绑定用户，无法删除')
    }
    roles.splice(index, 1)
    return ok()
  }),

  http.post('*/api/system/role/set-status', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const role = findRoleById(text(body.id))
    if (!role) return fail('ADMIN_ROLE_NOT_FOUND', '角色不存在')
    if (role.builtin && body.status === 'DISABLED') {
      return fail('ADMIN_BUILTIN_ROLE_IMMUTABLE', '内置角色不允许变更或删除')
    }
    if (body.status === 'ENABLED' || body.status === 'DISABLED') role.status = body.status
    role.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/role/bind-group', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const role = findRoleById(text(body.roleId))
    if (!role) return fail('ADMIN_ROLE_NOT_FOUND', '角色不存在')
    if (role.builtin) return fail('ADMIN_BUILTIN_ROLE_IMMUTABLE', '内置角色不允许变更或删除')
    const groupIds = [...new Set(textList(body.groupIds))]
    for (const groupId of groupIds) {
      const group = permissionGroups.find((item) => item.id === groupId)
      if (!group) return fail('ADMIN_PERMISSION_GROUP_NOT_FOUND', '权限组不存在')
    }
    role.groupIds = groupIds
    role.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/rbac-cache/refresh', async ({ request }) => {
    await delay(120)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const relationCount =
      users.reduce((total, item) => total + item.roleIds.length, 0) +
      roles.reduce((total, role) => total + role.groupIds.length, 0) +
      permissionGroups.reduce((total, group) => total + group.permissionIds.length, 0)
    return ok({
      version: String(now()),
      builtAt: now(),
      roleCount: roles.length,
      permissionCount: permissions.length,
      permissionGroupCount: permissionGroups.length,
      relationCount,
      durationMs: 120,
    })
  }),
]
