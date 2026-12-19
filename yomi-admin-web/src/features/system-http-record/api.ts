import { request, requestPage } from '@/lib/http'
import type { HttpRecordDetail, HttpRecordItem, HttpRecordQuery } from '@/api/types'

/** 分页查询 HTTP 访问记录 */
export function getHttpRecordPage(params: HttpRecordQuery, signal?: AbortSignal) {
  return requestPage<HttpRecordItem>({
    url: '/system/http-record',
    method: 'GET',
    params: { ...params },
    signal,
  })
}

/** 查询访问记录详情 */
export function getHttpRecordDetail(id: string, signal?: AbortSignal) {
  return request<HttpRecordDetail>({
    url: '/system/http-record/detail',
    method: 'GET',
    params: { id },
    signal,
  })
}
