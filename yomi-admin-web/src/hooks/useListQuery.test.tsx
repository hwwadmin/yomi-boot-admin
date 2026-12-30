import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListQuery } from '@/hooks/useListQuery'

const defaults = { page: 1, pageSize: 10, keyword: '', auditId: '', startTime: 100 }

function renderList() {
  const client = new QueryClient()
  const queryFn = vi.fn(async () => ({ items: [], total: 100 }))
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/?page=2&pageSize=20&keyword=old&startTime=12']}>
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    )
  }

  const { result } = renderHook(
    () => {
      const list = useListQuery({ defaults, queryKey: (params) => ['list', params], queryFn })
      const keyword = useDebouncedFilterInput(list.params.keyword, (value) =>
        list.updateParams({ keyword: value }, { resetPage: true }),
      )
      const auditId = useDebouncedFilterInput(list.params.auditId, (value) =>
        list.updateParams({ auditId: value }, { resetPage: true }),
      )
      return { ...list, keyword, auditId }
    },
    { wrapper: Wrapper },
  )
  return { result, queryFn }
}

describe('useListQuery', () => {
  it('submits every draft together and only refetches when filters are unchanged', async () => {
    const { result, queryFn } = renderList()
    await waitFor(() => expect(result.current.query.isSuccess).toBe(true))
    act(() => {
      result.current.keyword.setValue(' new ')
      result.current.auditId.setValue('123')
    })
    await act(async () => result.current.search(result.current.keyword, result.current.auditId))
    expect(result.current.params).toEqual({
      page: 1,
      pageSize: 20,
      keyword: 'new',
      auditId: '123',
      startTime: 12,
    })
    await waitFor(() => expect(result.current.query.isFetching).toBe(false))
    expect(queryFn).toHaveBeenCalledTimes(2)
    await act(async () => result.current.search(result.current.keyword, result.current.auditId))
    expect(queryFn).toHaveBeenCalledTimes(3)
  })

  it('clears unsubmitted drafts and restores defaults while keeping page size', async () => {
    const { result } = renderList()
    act(() => result.current.auditId.setValue('999'))
    await act(async () =>
      result.current.resetFilters(result.current.keyword, result.current.auditId),
    )
    expect(result.current.params).toEqual({ ...defaults, pageSize: 20 })
    expect(result.current.keyword.value).toBe('')
    expect(result.current.auditId.value).toBe('')
  })
})
