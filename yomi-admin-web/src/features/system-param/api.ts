import { request, requestPage } from '@/lib/http'
import { idempotencyHeaders } from '@/lib/idempotency'
import type {
  CreateParamPayload,
  ParamItem,
  ParamQuery,
  Status,
  UpdateParamPayload,
} from '@/api/types'

/** 分页查询系统参数 */
export function getParamPage(params: ParamQuery, signal?: AbortSignal) {
  return requestPage<ParamItem>({
    url: '/system/param',
    method: 'GET',
    params: { ...params },
    signal,
  })
}

/** 查询系统参数详情 */
export function getParamDetail(id: string, signal?: AbortSignal) {
  return request<ParamItem>({
    url: '/system/param/detail',
    method: 'GET',
    params: { id },
    signal,
  })
}

/** 创建系统参数 */
export function createParam(data: CreateParamPayload, idempotencyKey: string) {
  return request<ParamItem>({
    url: '/system/param/create',
    method: 'POST',
    data,
    headers: idempotencyHeaders(idempotencyKey),
  })
}

/** 更新系统参数 */
export function updateParam(data: UpdateParamPayload) {
  return request<null>({ url: '/system/param/update', method: 'POST', data })
}

/** 删除系统参数 */
export function deleteParam(id: string) {
  return request<null>({ url: '/system/param/delete', method: 'POST', data: { id } })
}

/** 设置参数启停 */
export function setParamStatus(id: string, status: Status) {
  return request<null>({ url: '/system/param/set-status', method: 'POST', data: { id, status } })
}
