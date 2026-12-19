import { expireSession } from '@/lib/auth'
import {
  bizApiError,
  httpApiError,
  invalidResponseError,
  networkApiError,
  SESSION_EXPIRED_CODES,
  timeoutApiError,
} from '@/lib/apiError'
import { getAuthToken } from '@/stores/auth'

/** yomi-boot 默认协议的成功码 */
const SUCCESS_CODE = 'OK'
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')
const REQUEST_TIMEOUT_MS = 15_000
const POST_DEDUP_WINDOW_MS = 500

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'

export type QueryValue = string | number | boolean | undefined | null

export interface RequestConfig {
  url: string
  method?: HttpMethod
  params?: Record<string, QueryValue>
  data?: unknown
  headers?: Record<string, string>
  silent?: boolean
  signal?: AbortSignal
}

export interface PageData<T> {
  items: T[]
  total: number
}

interface Envelope<T = unknown> {
  code: string
  msg: string
  timestamp: number
  data: T
}

interface PostRecord {
  promise: Promise<unknown>
  state: { settled: boolean; settledAt: number }
}

const postRecords = new Map<string, PostRecord>()

function isEnvelope(value: unknown): value is Envelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'string'
  )
}

/** 拼接查询串：跳过空串、null、undefined，保留 0 和 false */
function buildUrl(url: string, params?: Record<string, QueryValue>): string {
  const search = new URLSearchParams()
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue
      search.set(key, String(value))
    }
  }
  const query = search.toString()
  return `${API_BASE_URL}${url}${query ? `?${query}` : ''}`
}

/** POST 去重键：鉴权身份 + 请求头 + 地址 + 请求体（同址同参才视为重复） */
function postKey(config: RequestConfig): string {
  const body =
    config.data == null
      ? ''
      : typeof config.data === 'string'
        ? config.data
        : JSON.stringify(config.data)
  const token = getAuthToken()
  const headers = Object.entries(config.headers ?? {})
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key.toLowerCase()}=${value}`)
    .join('&')
  return `POST ${config.url} ${token} ${headers} ${body}`
}

/**
 * 发送请求；POST 默认防重复提交：
 * 相同键的请求在进行中或落定后窗口内只发一次，重复调用共享同一次结果。
 * GET 等请求不去重；输入触发的请求仍应在调用点防抖。
 */
function send<T>(config: RequestConfig): Promise<T> {
  if ((config.method ?? 'GET').toUpperCase() !== 'POST') {
    return execute<T>(config)
  }

  const key = postKey(config)
  const now = Date.now()

  // 惰性清理窗口外的历史记录
  for (const [recordKey, record] of postRecords) {
    if (record.state.settled && now - record.state.settledAt >= POST_DEDUP_WINDOW_MS) {
      postRecords.delete(recordKey)
    }
  }

  const existing = postRecords.get(key)
  if (
    existing &&
    (!existing.state.settled || now - existing.state.settledAt < POST_DEDUP_WINDOW_MS)
  ) {
    return existing.promise as Promise<T>
  }

  const state = { settled: false, settledAt: 0 }
  const promise = execute<unknown>(config).then(
    (data) => {
      state.settled = true
      state.settledAt = Date.now()
      return data
    },
    (error: unknown) => {
      postRecords.delete(key)
      throw error
    },
  )
  postRecords.set(key, { promise, state })
  return promise as Promise<T>
}

async function execute<T>(config: RequestConfig): Promise<T> {
  const method = (config.method ?? 'GET').toUpperCase()
  const meta = { method, url: config.url, silent: config.silent }
  const token = getAuthToken()
  const hasBody = config.data !== undefined

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)

  const signal = config.signal
    ? AbortSignal.any([controller.signal, config.signal])
    : controller.signal

  try {
    let response: Response
    try {
      response = await fetch(buildUrl(config.url, config.params), {
        method,
        headers: {
          Accept: 'application/json',
          ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...config.headers,
        },
        body: hasBody ? JSON.stringify(config.data) : undefined,
        signal,
      })
    } catch (reason) {
      // 调用方主动取消时不提示、不包装
      if (config.signal?.aborted) throw reason

      throw timedOut
        ? timeoutApiError(meta)
        : networkApiError(reason instanceof Error ? reason.message : 'network error', meta)
    }

    if (response.status === 401) {
      const hadToken = Boolean(token)
      const error = httpApiError(401, 'unauthorized', {
        ...meta,
        silent: Boolean(meta.silent) || hadToken,
      })
      expireSession()
      throw error
    }

    if (!response.ok) {
      throw httpApiError(response.status, response.statusText, meta)
    }

    let body: unknown
    try {
      body = await response.json()
    } catch {
      throw invalidResponseError(meta, response.status)
    }

    if (!isEnvelope(body)) {
      throw invalidResponseError(meta, response.status)
    }

    if (body.code === SUCCESS_CODE) {
      return body.data as T
    }

    if (SESSION_EXPIRED_CODES.has(body.code)) {
      const error = bizApiError(
        body.code,
        body.msg ?? '',
        { ...meta, silent: true },
        response.status,
      )
      expireSession()
      throw error
    }

    throw bizApiError(body.code, body.msg ?? '', meta, response.status)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 业务请求：只有 code === 'OK' 才会正常返回，这里直接解出 data。
 * 业务错误 / Token 失效 / 网络错误一律走 reject，调用方 catch 后无需重复提示。
 */
export function request<T>(config: RequestConfig): Promise<T> {
  return send<T>(config)
}

/** 分页请求：yomi-boot 默认协议分页载荷为 { items, total } */
export function requestPage<T>(config: RequestConfig): Promise<PageData<T>> {
  return send<PageData<T>>(config).then((data) => ({
    items: data?.items ?? [],
    total: data?.total ?? 0,
  }))
}
