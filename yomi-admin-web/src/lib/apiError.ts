export type ApiErrorKind = 'biz' | 'http' | 'network' | 'timeout' | 'invalid-response'

interface ApiErrorOptions {
  code: string
  msg: string
  kind: ApiErrorKind
  httpStatus?: number
  method?: string
  url?: string
  silent?: boolean
}

/**
 * 接口失败统一对象。
 * code 是前端唯一允许用于判断和本地化的字段；msg 是后端调试信息，只进 console。
 */
export class ApiError extends Error {
  readonly code: string
  readonly msg: string
  readonly kind: ApiErrorKind
  readonly httpStatus?: number
  readonly method?: string
  readonly url?: string
  readonly silent: boolean

  constructor(options: ApiErrorOptions) {
    super(`[${options.code}] ${options.msg}`)
    this.name = 'ApiError'
    this.code = options.code
    this.msg = options.msg
    this.kind = options.kind
    this.httpStatus = options.httpStatus
    this.method = options.method
    this.url = options.url
    this.silent = options.silent ?? false
  }
}

/** 登录态失效：由请求层统一清会话并回到登录页，不弹通用错误 */
export const SESSION_EXPIRED_CODES = new Set([
  'TOKEN_REQUIRED',
  'TOKEN_VALIDATE_FAILED',
  'TOKEN_INVALID',
])

interface RequestMeta {
  method?: string
  url?: string
  silent?: boolean
}

export function bizApiError(
  code: string,
  msg: string,
  meta: RequestMeta = {},
  httpStatus?: number,
): ApiError {
  return new ApiError({ code, msg, kind: 'biz', httpStatus, ...meta })
}

export function invalidResponseError(meta: RequestMeta = {}, httpStatus?: number): ApiError {
  return new ApiError({
    code: 'INVALID_RESPONSE',
    msg: 'unexpected response body',
    kind: 'invalid-response',
    httpStatus,
    ...meta,
  })
}

export function httpApiError(status: number, msg: string, meta: RequestMeta = {}): ApiError {
  return new ApiError({
    code: `HTTP_${status}`,
    msg,
    kind: 'http',
    httpStatus: status,
    ...meta,
  })
}

export function timeoutApiError(meta: RequestMeta = {}): ApiError {
  return new ApiError({ code: 'TIMEOUT', msg: 'request timeout', kind: 'timeout', ...meta })
}

export function networkApiError(msg: string, meta: RequestMeta = {}): ApiError {
  return new ApiError({ code: 'NETWORK_ERROR', msg, kind: 'network', ...meta })
}
