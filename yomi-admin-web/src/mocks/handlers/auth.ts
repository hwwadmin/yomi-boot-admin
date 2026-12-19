import { http, delay } from 'msw'

import { EMAIL_PATTERN, PHONE_PATTERN } from '@/lib/validation'

import { captchaStore, identity, now, tokens, userPasswords, users } from '../db'

import { ok, fail, readBody, text, currentUser, unauthorized, createCaptcha } from './shared'

export const authHandlers = [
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
]
