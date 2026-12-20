import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'

describe('useDebouncedFilterInput', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('commits trimmed value after debounce and syncs external applied value', () => {
    const commit = vi.fn()
    const { result, rerender } = renderHook(
      ({ applied }) => useDebouncedFilterInput(applied, commit),
      { initialProps: { applied: '' } },
    )

    act(() => result.current.setValue('  ops '))
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(commit).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(commit).toHaveBeenCalledWith('ops')

    rerender({ applied: 'ops' })
    expect(result.current.value).toBe('  ops ')
    let submitted = true
    act(() => {
      submitted = result.current.submit()
    })
    expect(submitted).toBe(false)

    rerender({ applied: 'reset' })
    expect(result.current.value).toBe('reset')
  })

  it('submits immediately and clears applied value right away', () => {
    const commit = vi.fn()
    const { result, rerender } = renderHook(
      ({ applied }) => useDebouncedFilterInput(applied, commit),
      { initialProps: { applied: 'ops' } },
    )

    act(() => result.current.setValue(' team '))
    let submitted = false
    act(() => {
      submitted = result.current.submit()
    })
    expect(submitted).toBe(true)
    expect(commit).toHaveBeenLastCalledWith('team')

    rerender({ applied: 'team' })
    act(() => result.current.clear())
    expect(result.current.value).toBe('')
    expect(commit).toHaveBeenLastCalledWith('')
  })
})
