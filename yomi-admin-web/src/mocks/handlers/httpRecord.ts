import { http, delay } from 'msw'

import { httpRecordItem, httpRecords } from '../db'

import { ok, fail, currentUser, unauthorized, pageOf } from './shared'

export const httpRecordHandlers = [
  http.get('*/api/system/http-record', async ({ request }) => {
    await delay(50)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const keyword = (query.get('keyword') ?? '').trim().toLowerCase()
    const traceParent = (query.get('traceParent') ?? '').trim().toLowerCase()
    const method = query.get('method') ?? ''
    const statusClass = query.get('statusClass') ?? ''
    const startTime = Number(query.get('startTime')) || 0
    const endTime = Number(query.get('endTime')) || 0
    const filtered = httpRecords.filter((record) => {
      if (traceParent && record.traceParent.toLowerCase() !== traceParent) return false
      const matchKeyword =
        !keyword ||
        record.path.toLowerCase().includes(keyword) ||
        record.route.toLowerCase().includes(keyword) ||
        record.traceParent.toLowerCase().includes(keyword) ||
        record.clientIp.toLowerCase().includes(keyword)
      const matchStatusClass =
        !statusClass || String(Math.floor(record.statusCode / 100)) === statusClass.charAt(0)
      const matchTime =
        (!startTime || record.requestAt >= startTime) && (!endTime || record.requestAt <= endTime)
      return matchKeyword && (!method || record.method === method) && matchStatusClass && matchTime
    })
    return ok(pageOf(filtered.map(httpRecordItem), query))
  }),

  http.get('*/api/system/http-record/detail', async ({ request }) => {
    await delay(40)
    const user = currentUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams
    const record = httpRecords.find((item) => item.id === query.get('id'))
    if (!record) return fail('ADMIN_HTTP_RECORD_NOT_FOUND', '访问记录不存在')
    return ok(record)
  }),
]
