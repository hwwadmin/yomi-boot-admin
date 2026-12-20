import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useListPagination } from '@/hooks/useListPagination'

interface Params {
  page: number
  pageSize: number
  keyword: string
}

const params: Params = { page: 2, pageSize: 10, keyword: '' }

describe('useListPagination', () => {
  it('maps pagination callbacks to URL param updates', () => {
    const updateParams = vi.fn()
    const { result } = renderHook(() =>
      useListPagination({ params, updateParams, total: 42, ready: true }),
    )

    expect(result.current.total).toBe(42)
    expect(result.current.page).toBe(2)

    result.current.onPageChange(3)
    expect(updateParams).toHaveBeenCalledWith({ page: 3 })

    result.current.onPageSizeChange(20)
    expect(updateParams).toHaveBeenCalledWith({ pageSize: 20, page: 1 })
  })

  it('clamps the page once the query is ready', () => {
    const updateParams = vi.fn()
    renderHook(() =>
      useListPagination({
        params: { ...params, page: 5 },
        updateParams,
        total: 12,
        ready: true,
      }),
    )
    expect(updateParams).toHaveBeenCalledWith({ page: 2 })
  })
})
