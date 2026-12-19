import { request, requestPage } from '@/lib/http'
import { idempotencyHeaders } from '@/lib/idempotency'
import type {
  CreateRolePayload,
  RbacCacheRefreshResult,
  RoleDetail,
  RoleItem,
  RoleQuery,
  Status,
  UpdateRolePayload,
} from '@/api/types'

/** 分页查询角色 */
export function getRolePage(params: RoleQuery) {
  return requestPage<RoleItem>({ url: '/system/role', method: 'GET', params: { ...params } })
}

/** 查询角色详情 */
export async function getRoleDetail(id: string): Promise<RoleDetail> {
  const detail = await request<RoleDetail>({
    url: '/system/role/detail',
    method: 'GET',
    params: { id },
  })
  return {
    ...detail,
    groupIds: detail.groupIds ?? [],
    permissionIds: detail.permissionIds ?? [],
    effectivePermissionIds: detail.effectivePermissionIds ?? [],
  }
}

/** 创建角色 */
export function createRole(data: CreateRolePayload, idempotencyKey: string) {
  return request<RoleItem>({
    url: '/system/role/create',
    method: 'POST',
    data,
    headers: idempotencyHeaders(idempotencyKey),
  })
}

/** 更新角色资料 */
export function updateRole(data: UpdateRolePayload) {
  return request<null>({ url: '/system/role/update', method: 'POST', data })
}

/** 删除角色 */
export function deleteRole(id: string) {
  return request<null>({ url: '/system/role/delete', method: 'POST', data: { id } })
}

/** 设置角色启停 */
export function setRoleStatus(id: string, status: Status) {
  return request<null>({ url: '/system/role/set-status', method: 'POST', data: { id, status } })
}

/** 覆盖角色权限组 */
export function bindRoleGroups(roleId: string, groupIds: string[]) {
  return request<null>({
    url: '/system/role/bind-group',
    method: 'POST',
    data: { roleId, groupIds },
  })
}

/** 全量重建鉴权缓存 */
export function refreshRbacCache() {
  return request<RbacCacheRefreshResult>({ url: '/system/rbac-cache/refresh', method: 'POST' })
}
