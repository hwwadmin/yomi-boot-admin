import { request } from '@/lib/http'
import { idempotencyHeaders } from '@/lib/idempotency'
import type {
  CaptchaChallenge,
  ChangePasswordPayload,
  IdentityView,
  LoginConfig,
  LoginParams,
  LoginResult,
  UpdateProfilePayload,
} from '@/api/types'

/** 归一化身份视图中的数组字段，后端 nil slice 会序列化为 null */
function normalizeIdentity(user: IdentityView): IdentityView {
  return {
    ...user,
    roles: user.roles ?? [],
    permissions: user.permissions ?? [],
    menus: user.menus ?? [],
  }
}

/** 登录页公开配置 */
export function getLoginConfig() {
  return request<LoginConfig>({ url: '/auth/config', method: 'GET', silent: true })
}

/** 登录图形验证码 */
export function getCaptcha(options: { silent?: boolean } = {}) {
  return request<CaptchaChallenge>({ url: '/auth/captcha', method: 'GET', silent: options.silent })
}

/** 登录 */
export async function login(data: LoginParams): Promise<LoginResult> {
  const result = await request<LoginResult>({ url: '/auth/login', method: 'POST', data })
  return { token: result.token, user: normalizeIdentity(result.user) }
}

/** 当前登录用户信息 */
export async function getProfile(): Promise<IdentityView> {
  const user = await request<IdentityView>({ url: '/auth/profile', method: 'GET' })
  return normalizeIdentity(user)
}

/** 更新当前登录用户资料 */
export async function updateProfile(data: UpdateProfilePayload): Promise<IdentityView> {
  const user = await request<IdentityView>({ url: '/auth/profile', method: 'POST', data })
  return normalizeIdentity(user)
}

/** 退出登录 */
export function logout() {
  return request<null>({ url: '/auth/logout', method: 'POST' })
}

/** 修改当前登录用户密码 */
export function changePassword(data: ChangePasswordPayload, idempotencyKey: string) {
  return request<null>({
    url: '/auth/password',
    method: 'POST',
    data,
    headers: idempotencyHeaders(idempotencyKey),
  })
}
