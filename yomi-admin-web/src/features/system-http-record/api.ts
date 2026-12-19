import { request, requestPage } from '@/lib/http'
import type { HttpRecordDetail, HttpRecordItem, HttpRecordQuery } from '@/api/types'

/** 分页查询 HTTP 访问记录 */
export function getHttpRecordPage(params: HttpRecordQuery) {
  return requestPage<HttpRecordItem>({
    url: '/system/http-record',
    method: 'GET',
    params: { ...params },
  })
}

/** 查询访问记录详情 */
export function getHttpRecordDetail(id: string) {
  return request<HttpRecordDetail>({
    url: '/system/http-record/detail',
    method: 'GET',
    params: { id },
  })
}
