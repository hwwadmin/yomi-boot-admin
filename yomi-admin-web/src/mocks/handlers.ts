import { delay, http, HttpResponse } from 'msw'

import type { ParamValueType } from '@/api/types'

import {
  auditLogItem,
  auditLogs,
  captchaStore,
  findRoleById,
  findUserById,
  groupView,
  httpRecordItem,
  httpRecords,
  identity,
  isSuper,
  nextId,
  now,
  params,
  permissionGroups,
  permissions,
  roleDetail,
  roleView,
  roles,
  sessionView,
  sessions,
  tokens,
  userPasswords,
  users,
  userView,
  type MockPermissionGroup,
  type MockRole,
  type MockUserRecord,
} from './db'

type Body = Record<string, unknown>

const ok = <T>(data?: T) =>
  HttpResponse.json({
    code: 'OK',
    msg: 'success',
    timestamp: Date.now(),
    ...(data === undefined ? {} : { data }),
  })

const fail = (code: string, msg = code) => HttpResponse.json({ code, msg, timestamp: Date.now() })

async function readBody(request: Request): Promise<Body> {
  try {
    const value: unknown = await request.json()
    if (typeof value === 'object' && value !== null) return value as Body
    return {}
  } catch {
    return {}
  }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value)
}

function paramValueType(value: unknown): ParamValueType {
  const raw = text(value)
  return raw === 'BOOL' || raw === 'INT' || raw === 'JSON' ? raw : 'STRING'
}

function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

function currentUser(request: Request): MockUserRecord | null {
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) return null
  const token = header.slice('Bearer '.length)
  let username = tokens.get(token)
  if (username === undefined && token.startsWith('mock.')) {
    const rest = token.slice('mock.'.length)
    const dot = rest.indexOf('.')
    username = decodeURIComponent(dot === -1 ? rest : rest.slice(0, dot))
  }
  if (!username) return null
  return users.find((user) => user.username === username) ?? null
}

function unauthorized() {
  return fail('TOKEN_REQUIRED', '登录已过期，请重新登录')
}

function pageOf<T>(items: T[], query: URLSearchParams) {
  const page = Math.max(1, Number(query.get('page')) || 1)
  const pageSize = Math.min(200, Math.max(1, Number(query.get('pageSize')) || 10))
  const start = (page - 1) * pageSize
  return { items: items.slice(start, start + pageSize), total: items.length }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^1\d{10}$/

function createCaptcha() {
  for (const [key, value] of captchaStore) {
    if (value.expiresAt < now()) captchaStore.delete(key)
  }
  const code = String(Math.floor(1000 + Math.random() * 9000))
  const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  const expiresIn = 180
  captchaStore.set(id, { code, expiresAt: now() + expiresIn * 1000 })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="60" viewBox="0 0 160 60"><rect width="160" height="60" fill="rgb(242,243,245)"/><text x="80" y="42" text-anchor="middle" font-family="monospace" font-size="32" font-weight="700" letter-spacing="8" fill="rgb(48,49,51)">${code}</text></svg>`
  return {
    id,
    image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    expiresIn,
  }
}

export const handlers = [
  http.get('*/api/auth/config', async () => {
    await delay(30)
    return ok({ captchaRequired: true })
  }),

  http.get('*/api/auth/captcha', async () => {
    await delay(40)
    return ok(createCaptcha())
  }),

  http.post('*/api/auth/login', async ({ request }) => {
    await delay(100)
    const body = await readBody(request)
    const username = text(body.username).trim()
    const password = text(body.password)
    const captchaId = text(body.captchaId)
    const captchaCode = text(body.captchaCode).trim()

    const issued = captchaStore.get(captchaId)
    captchaStore.delete(captchaId)
    if (!issued || issued.expiresAt < now()) {
      return fail('ADMIN_CAPTCHA_INVALID', '验证码已失效，请刷新后重试')
    }
    if (issued.code !== captchaCode) {
      return fail('ADMIN_CAPTCHA_MISMATCH', '验证码错误')
    }

    const user = users.find((item) => item.username === username)
    if (!user) {
      return fail('ADMIN_INVALID_CREDENTIAL', '用户名或密码错误')
    }
    const expected = userPasswords.get(username) ?? (username === 'admin' ? 'admin123' : 'test1234')
    if (password !== expected) {
      return fail('ADMIN_INVALID_CREDENTIAL', '用户名或密码错误')
    }
    if (user.status === 'DISABLED') {
      return fail('ADMIN_USER_DISABLED', '账号已被禁用')
    }
    const token = `mock.${encodeURIComponent(username)}.${Date.now().toString(36)}`
    tokens.set(token, username)
    return ok({ token, user: identity(user) })
  }),

  http.get('*/api/auth/profile', async ({ request }) => {
    await delay(30)
    const user = currentUser(request)
    if (!user) return unauthorized()
    return ok(identity(user))
  }),

  http.post('*/api/auth/profile', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const nickname = text(body.nickname).trim()
    const email = text(body.email).trim()
    const phone = text(body.phone).trim()
    if (!nickname || nickname.length > 32) {
      return fail('ADMIN_INVALID_INPUT', '用户参数不合法')
    }
    if (email && !EMAIL_PATTERN.test(email)) {
      return fail('ADMIN_INVALID_INPUT', '用户参数不合法')
    }
    if (phone && !PHONE_PATTERN.test(phone)) {
      return fail('ADMIN_INVALID_INPUT', '用户参数不合法')
    }
    user.nickname = nickname
    user.email = email
    user.phone = phone
    return ok(identity(user))
  }),

  http.post('*/api/auth/logout', ({ request }) => {
    const header = request.headers.get('authorization')
    if (header?.startsWith('Bearer ')) tokens.set(header.slice('Bearer '.length), '')
    return ok()
  }),

  http.post('*/api/auth/password', async ({ request }) => {
    await delay(80)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const oldPassword = text(body.oldPassword)
    const newPassword = text(body.newPassword)
    const expected = userPasswords.get(user.username) ?? 'admin123'
    if (oldPassword !== expected) {
      return fail('ADMIN_OLD_PASSWORD_MISMATCH', '原密码不正确')
    }
    if (newPassword === oldPassword) {
      return fail('ADMIN_PASSWORD_UNCHANGED', '新密码不能与原密码相同')
    }
    if (newPassword.length < 6 || newPassword.length > 72) {
      return fail('ADMIN_INVALID_INPUT', '密码长度不合法')
    }
    userPasswords.set(user.username, newPassword)
    for (const [token, username] of tokens) {
      if (username === user.username) tokens.set(token, '')
    }
    return ok()
  }),

  http.get('*/api/system/user', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const roleId = (query.get('roleId') ?? '').trim()
    const status = (query.get('status') ?? '').trim()
    const filtered = users.filter((item) => {
      if (
        keyword &&
        !item.username.toLowerCase().includes(keyword) &&
        !item.nickname.toLowerCase().includes(keyword)
      ) {
        return false
      }
      if (roleId && !item.roleIds.includes(roleId)) return false
      if (status && item.status !== status) return false
      return true
    })
    return ok(pageOf(filtered.map(userView), query))
  }),

  http.post('*/api/system/user/create', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const username = text(body.username).trim()
    const password = text(body.password)
    if (!username || !password) return fail('ADMIN_INVALID_INPUT', '用户参数不合法')
    if (users.some((item) => item.username === username)) {
      return fail('ADMIN_USERNAME_EXISTS', '用户名已存在')
    }
    users.unshift({
      id: nextId('user'),
      username,
      nickname: text(body.nickname).trim() || username,
      email: text(body.email).trim(),
      phone: text(body.phone).trim(),
      status: body.status === 'DISABLED' ? 'DISABLED' : 'ENABLED',
      roleIds: [],
      createdAt: now(),
    })
    userPasswords.set(username, password)
    return ok()
  }),

  http.post('*/api/system/user/update', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const target = findUserById(text(body.id))
    if (!target) return fail('ADMIN_USER_NOT_FOUND', '用户不存在')
    if (isSuper(target) && !isSuper(user)) {
      return fail('ADMIN_ONLY_SUPER_CAN_MANAGE_SUPER', '只有超级管理员可以停用或删除超级管理员账号')
    }
    if (target.id === user.id && body.status === 'DISABLED') {
      return fail('ADMIN_CANNOT_OPERATE_SELF', '不能操作当前登录账号')
    }
    if (body.nickname !== undefined) target.nickname = text(body.nickname).trim()
    if (body.email !== undefined) target.email = text(body.email).trim()
    if (body.phone !== undefined) target.phone = text(body.phone).trim()
    if (body.status === 'DISABLED' || body.status === 'ENABLED') target.status = body.status
    return ok()
  }),

  http.post('*/api/system/user/delete', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    if (id === user.id) return fail('ADMIN_CANNOT_OPERATE_SELF', '不能操作当前登录账号')
    const index = users.findIndex((item) => item.id === id)
    if (index === -1) return ok()
    const target = users[index]!
    if (isSuper(target) && !isSuper(user)) {
      return fail('ADMIN_ONLY_SUPER_CAN_MANAGE_SUPER', '只有超级管理员可以停用或删除超级管理员账号')
    }
    users.splice(index, 1)
    for (let i = sessions.length - 1; i >= 0; i -= 1) {
      if (sessions[i]!.userId === id) sessions.splice(i, 1)
    }
    return ok()
  }),

  http.post('*/api/system/user/reset-password', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    const newPassword = text(body.newPassword)
    if (!isSuper(user)) {
      return fail('ADMIN_ONLY_SUPER_CAN_RESET_PASSWORD', '只有超级管理员可以重置其他用户的密码')
    }
    if (id === user.id) return fail('ADMIN_CANNOT_OPERATE_SELF', '不能操作当前登录账号')
    const target = findUserById(id)
    if (!target) return fail('ADMIN_USER_NOT_FOUND', '用户不存在')
    if (newPassword.length < 6 || newPassword.length > 72) {
      return fail('ADMIN_INVALID_INPUT', '密码长度不合法')
    }
    userPasswords.set(target.username, newPassword)
    for (let i = sessions.length - 1; i >= 0; i -= 1) {
      if (sessions[i]!.userId === id) sessions.splice(i, 1)
    }
    return ok()
  }),

  http.get('*/api/system/user/role', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const target = findUserById(query.get('userId') ?? '')
    if (!target) return fail('ADMIN_USER_NOT_FOUND', '用户不存在')
    return ok({ roles: roles.map(roleView), roleIds: target.roleIds })
  }),

  http.post('*/api/system/user/bind-role', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const target = findUserById(text(body.userId))
    if (!target) return fail('ADMIN_USER_NOT_FOUND', '用户不存在')
    const roleIds = [...new Set(textList(body.roleIds))]
    for (const roleId of roleIds) {
      const role = findRoleById(roleId)
      if (!role) return fail('ADMIN_ROLE_NOT_FOUND', '角色不存在')
      if (role.status === 'DISABLED') {
        return fail('ADMIN_RELATED_DISABLED', '关联的角色、权限组或权限已停用，请先启用或移除')
      }
    }
    const targetHasSuper = target.roleIds.includes('r1')
    const nextHasSuper = roleIds.includes('r1')
    if ((targetHasSuper || nextHasSuper) && !isSuper(user)) {
      return fail('ADMIN_ONLY_SUPER_CAN_GRANT_SUPER', '只有超级管理员可以变更超级管理员角色')
    }
    if (target.id === user.id && isSuper(user) && !nextHasSuper) {
      return fail('ADMIN_CANNOT_UNBIND_SELF_SUPER', '不能解绑自己的超级管理员角色')
    }
    target.roleIds = roleIds
    return ok()
  }),

  http.get('*/api/system/user/session', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const userId = (query.get('userId') ?? '').trim()
    const items = sessions
      .filter((session) => session.userId === userId)
      .map((session) => sessionView(session, user))
    return ok(items)
  }),

  http.post('*/api/system/user/session/revoke', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const userId = text(body.userId)
    const sessionId = text(body.sessionId)
    const index = sessions.findIndex(
      (session) => session.userId === userId && session.sessionId === sessionId,
    )
    if (index === -1) return ok()
    if (userId === user.id && sessionId === 'mock-session-current') {
      return fail('ADMIN_CANNOT_OPERATE_SELF', '不能操作当前登录账号')
    }
    const target = findUserById(userId)
    if (target && isSuper(target) && !isSuper(user)) {
      return fail('ADMIN_ONLY_SUPER_CAN_KICK_SUPER', '只有超级管理员可以强制下线超级管理员账号')
    }
    sessions.splice(index, 1)
    return ok()
  }),

  http.post('*/api/system/user/session/revoke-all', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const userId = text(body.userId)
    if (userId === user.id) return fail('ADMIN_CANNOT_OPERATE_SELF', '不能操作当前登录账号')
    const target = findUserById(userId)
    if (target && isSuper(target) && !isSuper(user)) {
      return fail('ADMIN_ONLY_SUPER_CAN_KICK_SUPER', '只有超级管理员可以强制下线超级管理员账号')
    }
    for (let i = sessions.length - 1; i >= 0; i -= 1) {
      if (sessions[i]!.userId === userId) sessions.splice(i, 1)
    }
    return ok()
  }),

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

  http.get('*/api/system/http-record', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const method = query.get('method') ?? ''
    const statusClass = query.get('statusClass') ?? ''
    const startTime = Number(query.get('startTime')) || 0
    const endTime = Number(query.get('endTime')) || 0
    const filtered = httpRecords.filter((record) => {
      const matchKeyword =
        !keyword ||
        record.path.toLowerCase().includes(keyword) ||
        record.traceParent.toLowerCase().includes(keyword) ||
        record.clientIp.toLowerCase().includes(keyword)
      const matchStatusClass =
        !statusClass || String(Math.floor(record.statusCode / 100)) === statusClass.charAt(0)
      const matchTime =
        (!startTime || record.requestAt >= startTime) && (!endTime || record.requestAt <= endTime)
      return matchKeyword && (!method || record.method === method) && matchStatusClass && matchTime
    })
    return ok(pageOf(filtered.map(httpRecordItem), query))
  }),

  http.get('*/api/system/http-record/detail', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const record = httpRecords.find((item) => item.id === query.get('id'))
    if (!record) return fail('ADMIN_HTTP_RECORD_NOT_FOUND', '访问记录不存在')
    return ok(record)
  }),

  http.get('*/api/system/param', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const valueType = query.get('valueType') ?? ''
    const status = query.get('status') ?? ''
    const filtered = params.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.key.toLowerCase().includes(keyword) ||
        item.name.toLowerCase().includes(keyword) ||
        item.remark.toLowerCase().includes(keyword)
      return (
        matchKeyword &&
        (!valueType || item.valueType === valueType) &&
        (!status || item.status === status)
      )
    })
    return ok(pageOf(filtered, query))
  }),

  http.get('*/api/system/param/detail', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const item = params.find((param) => param.id === query.get('id'))
    if (!item) return fail('ADMIN_PARAM_NOT_FOUND', '参数不存在')
    return ok(item)
  }),

  http.post('*/api/system/param/create', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const key = text(body.key).trim()
    if (params.some((item) => item.key === key)) {
      return fail('ADMIN_PARAM_KEY_EXISTS', '参数键已存在')
    }
    const valueType = paramValueType(body.valueType)
    const item = {
      id: nextId('param'),
      key,
      value: text(body.value),
      valueType,
      name: text(body.name).trim() || key,
      remark: text(body.remark).trim(),
      status: 'ENABLED' as const,
      createTime: now(),
      updateTime: now(),
    }
    params.unshift(item)
    return ok(item)
  }),

  http.post('*/api/system/param/update', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const item = params.find((param) => param.id === text(body.id))
    if (!item) return fail('ADMIN_PARAM_NOT_FOUND', '参数不存在')
    if (body.value !== undefined) item.value = text(body.value)
    if (body.name !== undefined) item.name = text(body.name).trim()
    if (body.remark !== undefined) item.remark = text(body.remark).trim()
    item.updateTime = now()
    return ok()
  }),

  http.post('*/api/system/param/delete', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const id = text(body.id)
    const index = params.findIndex((param) => param.id === id)
    if (index === -1) return ok()
    params.splice(index, 1)
    return ok()
  }),

  http.post('*/api/system/param/set-status', async ({ request }) => {
    await delay(60)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const body = await readBody(request)
    const item = params.find((param) => param.id === text(body.id))
    if (!item) return fail('ADMIN_PARAM_NOT_FOUND', '参数不存在')
    if (body.status === 'ENABLED' || body.status === 'DISABLED') item.status = body.status
    item.updateTime = now()
    return ok()
  }),

  http.get('*/api/system/audit-log', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const eventCode = query.get('eventCode') ?? ''
    const phase = query.get('phase') ?? ''
    const result = query.get('result') ?? ''
    const auditId = (query.get('auditId') ?? '').trim()
    const startTime = Number(query.get('startTime')) || 0
    const endTime = Number(query.get('endTime')) || 0
    const filtered = auditLogs.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.operatorName.toLowerCase().includes(keyword) ||
        item.clientIp.includes(keyword)
      const matchTime =
        (!startTime || item.createTime >= startTime) && (!endTime || item.createTime <= endTime)
      return (
        matchKeyword &&
        (!eventCode || item.eventCode === eventCode) &&
        (!phase || item.phase === phase) &&
        (!result || item.result === result) &&
        (!auditId || item.auditId === auditId) &&
        matchTime
      )
    })
    return ok(pageOf(filtered.map(auditLogItem), query))
  }),
]
