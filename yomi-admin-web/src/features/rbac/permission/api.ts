import { request, requestPage } from '@/lib/http'
import { idempotencyHeaders } from '@/lib/idempotency'
import type {
  CreatePermissionPayload,
  PermissionItem,
  PermissionQuery,
  Status,
  UpdatePermissionPayload,
} from '@/api/types'

/** 分页查询权限 */
export function getPermissionPage(params: PermissionQuery, signal?: AbortSignal) {
  return requestPage<PermissionItem>({
    url: '/system/permission',
    method: 'GET',
    params: { ...params },
    signal,
  })
}

/** 拉取完整权限目录 */
export async function listAllPermissions(signal?: AbortSignal): Promise<PermissionItem[]> {
  const pageSize = 100
  const items: PermissionItem[] = []
  for (let page = 1; ; page += 1) {
    const { items: list, total } = await getPermissionPage({ page, pageSize }, signal)
    items.push(...list)
    if (list.length === 0 || items.length >= total) break
  }
  return items
}

/** 创建权限 */
export function createPermission(data: CreatePermissionPayload, idempotencyKey: string) {
  return request<PermissionItem>({
    url: '/system/permission/create',
    method: 'POST',
    data,
    headers: idempotencyHeaders(idempotencyKey),
  })
}

/** 更新权限资料 */
export function updatePermission(data: UpdatePermissionPayload) {
  return request<null>({ url: '/system/permission/update', method: 'POST', data })
}

/** 删除权限 */
export function deletePermission(id: string) {
  return request<null>({ url: '/system/permission/delete', method: 'POST', data: { id } })
}

/** 设置权限启停 */
export function setPermissionStatus(id: string, status: Status) {
  return request<null>({
    url: '/system/permission/set-status',
    method: 'POST',
    data: { id, status },
  })
}
