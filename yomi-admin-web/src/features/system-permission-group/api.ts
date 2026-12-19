import { request, requestPage } from '@/lib/http'
import { idempotencyHeaders } from '@/lib/idempotency'
import type {
  CreatePermissionGroupPayload,
  PermissionGroupDetail,
  PermissionGroupItem,
  PermissionGroupQuery,
  Status,
  UpdatePermissionGroupPayload,
} from '@/api/types'

/** 分页查询权限组 */
export function getPermissionGroupPage(params: PermissionGroupQuery) {
  return requestPage<PermissionGroupItem>({
    url: '/system/permission-group',
    method: 'GET',
    params: { ...params },
  })
}

/** 拉取完整权限组列表 */
export async function listAllPermissionGroups(): Promise<PermissionGroupItem[]> {
  const pageSize = 100
  const items: PermissionGroupItem[] = []
  for (let page = 1; ; page += 1) {
    const { items: list, total } = await getPermissionGroupPage({ page, pageSize })
    items.push(...list)
    if (list.length === 0 || items.length >= total) break
  }
  return items
}

/** 查询权限组详情 */
export async function getPermissionGroupDetail(id: string): Promise<PermissionGroupDetail> {
  const detail = await request<PermissionGroupDetail>({
    url: '/system/permission-group/detail',
    method: 'GET',
    params: { id },
  })
  return { ...detail, permissionIds: detail.permissionIds ?? [] }
}

/** 创建权限组 */
export function createPermissionGroup(data: CreatePermissionGroupPayload, idempotencyKey: string) {
  return request<PermissionGroupItem>({
    url: '/system/permission-group/create',
    method: 'POST',
    data,
    headers: idempotencyHeaders(idempotencyKey),
  })
}

/** 更新权限组资料 */
export function updatePermissionGroup(data: UpdatePermissionGroupPayload) {
  return request<null>({ url: '/system/permission-group/update', method: 'POST', data })
}

/** 删除权限组 */
export function deletePermissionGroup(id: string) {
  return request<null>({ url: '/system/permission-group/delete', method: 'POST', data: { id } })
}

/** 设置权限组启停 */
export function setPermissionGroupStatus(id: string, status: Status) {
  return request<null>({
    url: '/system/permission-group/set-status',
    method: 'POST',
    data: { id, status },
  })
}

/** 覆盖权限组权限 */
export function bindGroupPermissions(groupId: string, permissionIds: string[]) {
  return request<null>({
    url: '/system/permission-group/bind-permission',
    method: 'POST',
    data: { groupId, permissionIds },
  })
}
