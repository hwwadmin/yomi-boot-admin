import { useCallback, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router'

interface UpdateOptions {
  resetPage?: boolean
}

type ParamValue = string | number | undefined

export type ListParamParser<T> = (raw: string) => T | undefined

export type ListParamParsers<T extends object> = {
  [K in keyof T]?: ListParamParser<T[K]>
}

interface PendingSearch {
  base: URLSearchParams
  next: URLSearchParams
}

function parseParams<T extends object>(
  searchParams: URLSearchParams,
  defaults: T,
  parsers?: ListParamParsers<T>,
): T {
  const result: Record<string, unknown> = { ...(defaults as Record<string, unknown>) }
  for (const [key, fallback] of Object.entries(defaults)) {
    const raw = searchParams.get(key)
    if (raw === null) continue
    const parser = parsers?.[key as keyof T] as ListParamParser<unknown> | undefined
    if (parser) {
      const parsed = parser(raw)
      if (parsed !== undefined) result[key] = parsed
      continue
    }
    if (typeof fallback === 'number') {
      const parsed = Number(raw)
      if (Number.isInteger(parsed) && parsed > 0) result[key] = parsed
    } else {
      result[key] = raw
    }
  }
  return result as T
}

/** 列表筛选与分页同步到 URL query，刷新与回退不丢状态 */
export function useListParams<T extends object>(
  defaults: T,
  parsers?: ListParamParsers<T>,
): readonly [T, (patch: Partial<T>, options?: UpdateOptions) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const pendingRef = useRef<PendingSearch | null>(null)

  const params = useMemo(
    () => parseParams(searchParams, defaults, parsers),
    [defaults, parsers, searchParams],
  )

  const update = useCallback(
    (patch: Partial<T>, options: UpdateOptions = {}) => {
      // useSearchParams 的同 tick 多次调用共享闭包 params；按 URLSearchParams 对象引用串联合并
      const pending = pendingRef.current
      const base =
        pending?.base === searchParams
          ? new URLSearchParams(pending.next)
          : new URLSearchParams(searchParams)
      const next = new URLSearchParams(base)
      const current = parseParams(base, defaults, parsers)
      const merged: Record<string, unknown> = {
        ...(current as Record<string, unknown>),
        ...(patch as Record<string, unknown>),
      }
      if (options.resetPage && 'page' in defaults) merged.page = 1

      for (const [key, fallback] of Object.entries(defaults)) {
        const value = merged[key] as ParamValue
        if (value === undefined || value === '' || value === fallback) next.delete(key)
        else next.set(key, String(value))
      }
      pendingRef.current = { base: searchParams, next }
      setSearchParams(next, { replace: true })
    },
    [defaults, parsers, searchParams, setSearchParams],
  )

  return [params, update] as const
}
