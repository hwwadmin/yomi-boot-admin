import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { usePageBounds } from '@/hooks/usePageBounds'

describe('usePageBounds', () => {
  it('does not change page while total is unknown', () => {
    const onPageChange = vi.fn()
    renderHook(() => usePageBounds(3, undefined, 10, onPageChange))
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('clamps page to last page when out of range', () => {
    const onPageChange = vi.fn()
    const { rerender } = renderHook(
      ({ page, total }) => usePageBounds(page, total, 10, onPageChange),
      { initialProps: { page: 3, total: 15 } },
    )

    expect(onPageChange).toHaveBeenCalledWith(2)
    rerender({ page: 2, total: 15 })
    expect(onPageChange).toHaveBeenCalledTimes(1)
  })
})
