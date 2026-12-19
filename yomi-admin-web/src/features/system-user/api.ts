import { request, requestPage } from '@/lib/http'
import { idempotencyHeaders } from '@/lib/idempotency'
import type {
  CreateUserPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  UserItem,
  UserQuery,
  UserRoleBinding,
  UserSessionItem,
} from '@/api/types'

/** 分页查询用户 */
export function getUserPage(params: UserQuery) {
  return requestPage<UserItem>({ url: '/system/user', method: 'GET', params: { ...params } })
}

/** 查询全部用户（用于前端筛选与分页） */
export async function getAllUsers(): Promise<UserItem[]> {
  const pageSize = 100
  const first = await getUserPage({ page: 1, pageSize, keyword: '' })
  const total = first.total ?? 0
  const items = [...(first.items ?? [])]
  const pageCount = Math.ceil(total / pageSize)
  for (let page = 2; page <= pageCount; page += 1) {
    const next = await getUserPage({ page, pageSize, keyword: '' })
    items.push(...(next.items ?? []))
  }
  return items
}

/** 创建用户 */
export function createUser(data: CreateUserPayload, idempotencyKey: string) {
  return request<null>({
    url: '/system/user/create',
    method: 'POST',
    data,
    headers: idempotencyHeaders(idempotencyKey),
  })
}

/** 更新用户 */
export function updateUser(data: UpdateUserPayload) {
  return request<null>({ url: '/system/user/update', method: 'POST', data })
}

/** 删除用户 */
export function deleteUser(id: string) {
  return request<null>({ url: '/system/user/delete', method: 'POST', data: { id } })
}

/** 重置用户密码 */
export function resetUserPassword(data: ResetPasswordPayload) {
  return request<null>({ url: '/system/user/reset-password', method: 'POST', data })
}

/** 查询用户在线会话 */
export async function getUserSessions(userId: string): Promise<UserSessionItem[]> {
  const sessions = await request<UserSessionItem[] | null>({
    url: '/system/user/session',
    method: 'GET',
    params: { userId },
  })
  return sessions ?? []
}

/** 强制下线单个会话 */
export function revokeUserSession(userId: string, sessionId: string) {
  return request<null>({
    url: '/system/user/session/revoke',
    method: 'POST',
    data: { userId, sessionId },
  })
}

/** 强制下线用户全部会话 */
export function revokeUserSessions(userId: string) {
  return request<null>({
    url: '/system/user/session/revoke-all',
    method: 'POST',
    data: { userId },
  })
}

/** 查询用户角色绑定 */
export async function getUserRoles(userId: string): Promise<UserRoleBinding> {
  const binding = await request<UserRoleBinding>({
    url: '/system/user/role',
    method: 'GET',
    params: { userId },
  })
  return {
    roles: binding.roles ?? [],
    roleIds: binding.roleIds ?? [],
  }
}

/** 覆盖用户角色绑定 */
export function bindUserRoles(userId: string, roleIds: string[]) {
  return request<null>({
    url: '/system/user/bind-role',
    method: 'POST',
    data: { userId, roleIds },
  })
}
