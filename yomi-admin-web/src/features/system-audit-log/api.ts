import { requestPage } from '@/lib/http'
import type { AuditLogItem, AuditLogQuery } from '@/api/types'

/** 分页查询操作审计日志 */
export function getAuditLogPage(params: AuditLogQuery, signal?: AbortSignal) {
  return requestPage<AuditLogItem>({
    url: '/system/audit-log',
    method: 'GET',
    params: { ...params },
    signal,
  })
}
