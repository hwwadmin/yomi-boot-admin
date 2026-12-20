import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useSelectionState } from '@/hooks/useSelectionState'

describe('useSelectionState', () => {
  it('follows remote ids until toggled and resets for a new target', () => {
    const { result, rerender } = renderHook(
      ({ key, initial }) => useSelectionState(key, initial),
      { initialProps: { key: 'r1', initial: ['a'] } },
    )
    expect(result.current.selectedIds).toEqual(['a'])

    act(() => result.current.toggle('b', true))
    expect(result.current.selectedIds).toEqual(['a', 'b'])

    act(() => result.current.toggle('a', false))
    expect(result.current.selectedIds).toEqual(['b'])

    rerender({ key: 'r2', initial: ['c'] })
    expect(result.current.selectedIds).toEqual(['c'])
  })
})
