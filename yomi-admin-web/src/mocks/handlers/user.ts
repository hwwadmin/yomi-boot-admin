import { http, delay } from 'msw'

import {
  findRoleById,
  findUserById,
  isSuper,
  nextId,
  now,
  roleView,
  roles,
  sessionView,
  sessions,
  userPasswords,
  users,
  userView,
} from '../db'

import { ok, fail, readBody, text, textList, currentUser, unauthorized, pageOf } from './shared'

export const userHandlers = [
  http.get('*/api/system/user', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const username = (query.get('username') ?? '').trim().toLowerCase()
    const roleId = (query.get('roleId') ?? '').trim()
    const status = (query.get('status') ?? '').trim()
    const filtered = users.filter((item) => {
      if (username && item.username.toLowerCase() !== username) return false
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
]
