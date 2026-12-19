import { describe, expect, it } from 'vitest'

import { IDEMPOTENCY_KEY_HEADER, idempotencyHeaders, newIdempotencyKey } from '@/lib/idempotency'

describe('idempotency helpers', () => {
  it('generates unique non-empty keys', () => {
    const first = newIdempotencyKey()
    const second = newIdempotencyKey()
    expect(first).toBeTruthy()
    expect(second).toBeTruthy()
    expect(first).not.toBe(second)
  })

  it('builds header only when key is present', () => {
    expect(idempotencyHeaders('abc')).toEqual({ [IDEMPOTENCY_KEY_HEADER]: 'abc' })
    expect(idempotencyHeaders('')).toBeUndefined()
  })
})
