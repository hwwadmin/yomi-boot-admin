import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/apiError'
import { request, requestPage } from '@/lib/http'
import { useAuthStore } from '@/stores/auth'

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const fetchMock = vi.fn()

describe('http client', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('unwraps success envelope and sends auth and query params', async () => {
    useAuthStore.getState().setSession('token-1', {
      id: '1',
      username: 'admin',
      nickname: 'Admin',
      email: '',
      phone: '',
      roles: [],
      permissions: [],
      menus: [],
    })
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ code: 'OK', msg: 'success', timestamp: 1, data: { id: 'u1' } }),
    )

    const data = await request<{ id: string }>({
      url: '/system/user/detail',
      method: 'GET',
      params: { id: 'u1', keyword: '', page: 1, enabled: false, missing: undefined },
    })

    expect(data).toEqual({ id: 'u1' })
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/system/user/detail?id=u1&page=1&enabled=false')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token-1')
  })

  it('unwraps paginated payload with null safety', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        code: 'OK',
        msg: 'success',
        timestamp: 1,
        data: { items: [{ id: '1' }], total: 3 },
      }),
    )
    await expect(requestPage({ url: '/system/role', method: 'GET' })).resolves.toEqual({
      items: [{ id: '1' }],
      total: 3,
    })

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ code: 'OK', msg: 'success', timestamp: 1, data: null }),
    )
    await expect(requestPage({ url: '/system/role', method: 'GET' })).resolves.toEqual({
      items: [],
      total: 0,
    })
  })

  it('rejects with biz ApiError and keeps message raw', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ code: 'ADMIN_USER_NOT_FOUND', msg: 'db details', timestamp: 1 }),
    )
    await expect(
      request({ url: '/system/user', method: 'GET', silent: true }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      code: 'ADMIN_USER_NOT_FOUND',
      kind: 'biz',
      msg: 'db details',
    })
  })

  it('clears session on token expired business codes', async () => {
    useAuthStore.setState({ token: 'expired-token' })
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ code: 'TOKEN_REQUIRED', msg: 'login expired', timestamp: 1 }),
    )
    await expect(request({ url: '/auth/profile', method: 'GET' })).rejects.toBeInstanceOf(ApiError)
    expect(useAuthStore.getState().token).toBe('')
  })

  it('rejects invalid response bodies', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ hello: 'world' }))
    await expect(
      request({ url: '/auth/config', method: 'GET', silent: true }),
    ).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    })
  })

  it('maps http errors and 401 session expiry', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 404))
    await expect(request({ url: '/missing', method: 'GET', silent: true })).rejects.toMatchObject({
      code: 'HTTP_404',
      httpStatus: 404,
    })

    useAuthStore.setState({ token: 'expired-token' })
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 401))
    await expect(request({ url: '/auth/profile', method: 'GET' })).rejects.toMatchObject({
      code: 'HTTP_401',
    })
    expect(useAuthStore.getState().token).toBe('')
  })

  it('maps network errors', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(
      request({ url: '/auth/config', method: 'GET', silent: true }),
    ).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    })
  })

  it('deduplicates concurrent POST requests with the same body', async () => {
    let resolveFetch: (value: Response) => void = () => undefined
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        }),
    )

    const first = request<{ id: string }>({
      url: '/system/role/create',
      method: 'POST',
      data: { code: 'ops', name: 'Ops' },
    })
    const second = request<{ id: string }>({
      url: '/system/role/create',
      method: 'POST',
      data: { code: 'ops', name: 'Ops' },
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    resolveFetch(jsonResponse({ code: 'OK', msg: 'success', timestamp: 1, data: { id: 'r9' } }))
    await expect(Promise.all([first, second])).resolves.toEqual([{ id: 'r9' }, { id: 'r9' }])

    // 窗口外同一请求体重新发送
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ code: 'OK', msg: 'success', timestamp: 1, data: { id: 'r10' } }),
    )
    await request({
      url: '/system/role/create',
      method: 'POST',
      data: { code: 'other', name: 'Other' },
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not deduplicate GET requests', async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({ code: 'OK', msg: 'success', timestamp: 1, data: null }),
    )
    await Promise.all([
      request({ url: '/system/role', method: 'GET' }),
      request({ url: '/system/role', method: 'GET' }),
    ])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
