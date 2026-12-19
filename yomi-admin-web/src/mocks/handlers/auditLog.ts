import { http, delay } from 'msw'

import { auditLogItem, auditLogs } from '../db'

import { ok, currentUser, unauthorized, pageOf } from './shared'

export const auditLogHandlers = [
  http.get('*/api/system/audit-log', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const eventCode = query.get('eventCode') ?? ''
    const phase = query.get('phase') ?? ''
    const result = query.get('result') ?? ''
    const auditId = (query.get('auditId') ?? '').trim()
    const startTime = Number(query.get('startTime')) || 0
    const endTime = Number(query.get('endTime')) || 0
    const filtered = auditLogs.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.operatorName.toLowerCase().includes(keyword) ||
        item.clientIp.includes(keyword)
      const matchTime =
        (!startTime || item.createTime >= startTime) && (!endTime || item.createTime <= endTime)
      return (
        matchKeyword &&
        (!eventCode || item.eventCode === eventCode) &&
        (!phase || item.phase === phase) &&
        (!result || item.result === result) &&
        (!auditId || item.auditId === auditId) &&
        matchTime
      )
    })
    return ok(pageOf(filtered.map(auditLogItem), query))
  }),
]
