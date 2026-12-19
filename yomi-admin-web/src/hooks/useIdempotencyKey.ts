import { useMemo, useRef } from 'react'

import { newIdempotencyKey } from '@/lib/idempotency'

/** 一次提交意图的幂等键：失败重试复用，成功后清空 */
export function useIdempotencyKey() {
  const keyRef = useRef('')

  return useMemo(
    () => ({
      get() {
        if (!keyRef.current) keyRef.current = newIdempotencyKey()
        return keyRef.current
      },
      clear() {
        keyRef.current = ''
      },
      reset() {
        keyRef.current = ''
      },
    }),
    [],
  )
}
