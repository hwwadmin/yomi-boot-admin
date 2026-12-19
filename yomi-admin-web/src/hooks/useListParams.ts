import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

interface UpdateOptions {
  resetPage?: boolean
}

type ParamValue = string | number | undefined

/** 列表筛选与分页同步到 URL query，刷新与回退不丢状态 */
export function useListParams<T extends object>(
  defaults: T,
): readonly [T, (patch: Partial<T>, options?: UpdateOptions) => void] {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo(() => {
    const result: Record<string, unknown> = { ...(defaults as Record<string, unknown>) }
    for (const [key, fallback] of Object.entries(defaults)) {
      const raw = searchParams.get(key)
      if (raw === null) continue
      if (typeof fallback === 'number') {
        const parsed = Number(raw)
        if (Number.isInteger(parsed) && parsed > 0) result[key] = parsed
      } else {
        result[key] = raw
      }
    }
    return result as T
  }, [defaults, searchParams])

  const update = useCallback(
    (patch: Partial<T>, options: UpdateOptions = {}) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          const merged: Record<string, unknown> = {
            ...(params as Record<string, unknown>),
            ...(patch as Record<string, unknown>),
          }
          if (options.resetPage && 'page' in defaults) merged.page = 1

          for (const [key, fallback] of Object.entries(defaults)) {
            const value = merged[key] as ParamValue
            if (value === undefined || value === '' || value === fallback) next.delete(key)
            else next.set(key, String(value))
          }
          return next
        },
        { replace: true },
      )
    },
    [defaults, params, setSearchParams],
  )

  return [params, update] as const
}
