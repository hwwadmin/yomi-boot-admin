import type { HttpRecordDetail } from '@/api/types'

import { seedTime } from './constants'

const httpRecordSeeds = [
  { method: 'GET', path: '/api/system/user', statusCode: 200, bizCode: 'OK' },
  { method: 'GET', path: '/api/auth/profile', statusCode: 200, bizCode: 'OK' },
  {
    method: 'POST',
    path: '/api/system/user/create',
    statusCode: 200,
    bizCode: 'ADMIN_USERNAME_EXISTS',
  },
  { method: 'POST', path: '/api/system/role/update', statusCode: 200, bizCode: 'OK' },
  { method: 'POST', path: '/api/system/user/delete', statusCode: 200, bizCode: 'OK' },
  { method: 'GET', path: '/api/system/permission', statusCode: 404, bizCode: 'NOT_FOUND' },
  { method: 'GET', path: '/api/system/http-record', statusCode: 200, bizCode: 'OK' },
  { method: 'POST', path: '/api/auth/login', statusCode: 200, bizCode: 'OK' },
  {
    method: 'GET',
    path: '/api/system/http-record/detail',
    statusCode: 500,
    bizCode: 'INTERNAL_ERROR',
  },
  { method: 'GET', path: '/api/v1/health', statusCode: 200, bizCode: '' },
]

export const httpRecords: HttpRecordDetail[] = httpRecordSeeds.map((seed, index) => {
  const requestAt = seedTime - index * 60_000
  const id = String(100000000000010000n + BigInt(index + 1))
  return {
    id,
    serviceType: 'yomi-admin-backend',
    serviceVersion: 'v0.1.0',
    traceParent: `00-4bf92f3577b34da6a3ce929d0e0e4736-${String(index + 1).padStart(16, '0')}-01`,
    requestAt,
    durationMs: 8 + index * 3,
    method: seed.method,
    path: seed.path,
    route: seed.path,
    query: seed.method === 'GET' ? 'page=1&pageSize=10' : '',
    clientIp: '127.0.0.1',
    userAgent: 'Mozilla/5.0 (mock)',
    requestHeaders: JSON.stringify({ Authorization: '***', 'Content-Type': 'application/json' }),
    requestBody:
      seed.method === 'GET' ? '' : JSON.stringify({ username: 'admin', password: '***' }, null, 2),
    requestBodyTruncated: false,
    userId: index === 7 ? '0' : '100000000000000001',
    clientType: 'admin',
    statusCode: seed.statusCode,
    responseBody:
      seed.statusCode === 200
        ? JSON.stringify({ code: seed.bizCode, msg: 'success', data: {} }, null, 2)
        : '',
    responseBodyTruncated: false,
    bizCode: seed.bizCode,
    bizMsg: seed.statusCode === 200 ? 'success' : 'mock error',
    createTime: requestAt,
  }
})
