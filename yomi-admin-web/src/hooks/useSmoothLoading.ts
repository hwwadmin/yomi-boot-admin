import { useEffect, useRef, useState } from 'react'

const DEFAULT_MIN_DURATION = 250

/** 让 loading 至少持续一段时间，避免快速响应时加载态一闪而过 */
export function useSmoothLoading(loading: boolean, minDuration = DEFAULT_MIN_DURATION): boolean {
  const [visible, setVisible] = useState(loading)
  const [prevLoading, setPrevLoading] = useState(loading)
  const startedAtRef = useRef<number | null>(null)

  if (loading !== prevLoading) {
    setPrevLoading(loading)
    if (loading) setVisible(true)
  }

  useEffect(() => {
    if (loading) startedAtRef.current = Date.now()
  }, [loading])

  useEffect(() => {
    if (loading || !visible) return
    const startedAt = startedAtRef.current ?? Date.now()
    const remaining = Math.max(0, minDuration - (Date.now() - startedAt))
    const timer = window.setTimeout(() => {
      startedAtRef.current = null
      setVisible(false)
    }, remaining)
    return () => window.clearTimeout(timer)
  }, [loading, visible, minDuration])

  return visible
}
