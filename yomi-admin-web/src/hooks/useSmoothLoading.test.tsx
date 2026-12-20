import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useSmoothLoading } from '@/hooks/useSmoothLoading'

describe('useSmoothLoading', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps loading visible for the minimum duration after loading ends', () => {
    const { result, rerender } = renderHook(({ loading }) => useSmoothLoading(loading), {
      initialProps: { loading: true },
    })
    expect(result.current).toBe(true)

    act(() => {
      vi.advanceTimersByTime(50)
    })
    rerender({ loading: false })
    expect(result.current).toBe(true)

    act(() => {
      vi.advanceTimersByTime(199)
    })
    expect(result.current).toBe(true)

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe(false)
  })

  it('shows loading immediately again when a new request starts', () => {
    const { result, rerender } = renderHook(({ loading }) => useSmoothLoading(loading), {
      initialProps: { loading: true },
    })
    rerender({ loading: false })
    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(result.current).toBe(false)

    rerender({ loading: true })
    expect(result.current).toBe(true)
  })
})
